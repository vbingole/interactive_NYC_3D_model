// Read a sorted BBBike OSM PBF. Only the fields used to build this scene are retained.
// PBF encoding: https://wiki.openstreetmap.org/wiki/PBF_Format
#include <algorithm>
#include <cstdint>
#include <string>
#include <vector>
#include <iostream>
#include <sstream>
#include <unordered_map>
#include <unordered_set>
#include <stdexcept>
#include <cmath>
#include <zlib.h>
using namespace std;
using ll=int64_t;
struct Buf {
 const unsigned char *p=nullptr,*end=nullptr;
 bool more()const{return p && p<end;}
 ll var(){uint64_t a=0;for(int shift=0;shift<64&&more();shift+=7){int b=*p++;a|=uint64_t(b&127)<<shift;if(b<128)return ll(a);}throw runtime_error("bad varint");}
 ll zig(){ll n=var();return (uint64_t(n)>>1)^-(n&1);}
 Buf sub(ll n){if(n<0||n>end-p)throw runtime_error("bad length");p+=n;return {p-n,p};}
 string str(){return string((const char*)p,end-p);}
};
struct Field{
 int n=0;ll value=0;Buf b;
 bool next(Buf& r){if(!r.more())return false;ll k=r.var();n=k>>3;
 switch(k&7){case 0:value=r.var();break;case 1:r.sub(8);break;case 2:b=r.sub(r.var());break;case 5:r.sub(4);break;default:throw runtime_error("unknown field type");}return true;}
};
struct Point{int x,z;bool in()const{return x>=-96000&&x<=96500&&z>=-150000&&z<=110000;}};
unordered_map<ll,Point> nodes;
vector<string> dict;
unordered_set<string> keep={"building","building:part","building:levels","building:min_level","height","min_height","roof:shape","roof:height","name","name:en","highway","bridge","tunnel","leisure","man_made","landuse","natural","water","amenity","tourism","railway","historic","aeroway","place","artwork_type","oneway","lanes","traffic_sign","ref","waterway","layer","type","barrier","location","memorial","religion","material","building:material","building:colour","addr:street","addr:housenumber","route","junction","area","bridge:name","shop","public_transport","tree:row"};
vector<char> allow;
using Tags=vector<pair<int,int>>;
void tags(const Tags& t){for(auto [k,v]:t)if(allow.at(k))cout<<dict[k]<<'='<<dict.at(v)<<'\t';cout<<'\n';}
void block(Buf b){
 vector<Buf> groups;ll gran=100,loff=0,aoff=0;dict.clear();allow.clear();Field f;
 while(f.next(b)){
 if(f.n==1){Field s;while(s.next(f.b))if(s.n==1){auto v=s.b.str();for(char& c:v)if(c=='\r'||c=='\n'||c=='\t')c=' ';allow.push_back(keep.count(v));dict.push_back(v);}}
 if(f.n==2)groups.push_back(f.b);
 if(f.n==17)gran=f.value;
 if(f.n==19)aoff=f.value;
 if(f.n==20)loff=f.value;
 }
 for(auto g:groups)while(f.next(g)){
 Field a;Buf ks,vs,refs,roles,types;ll id=0;
 if(f.n==2){
 Buf ids,ys,xs,kv;while(a.next(f.b)){if(a.n==1)ids=a.b;if(a.n==8)ys=a.b;if(a.n==9)xs=a.b;if(a.n==10)kv=a.b;}
 ll lat=0,lon=0;Tags tt;
 while(ids.more()){id+=ids.zig();lon+=xs.zig();lat+=ys.zig();Point pt={int(lround((loff+gran*lon+73980000000LL)*.0008444)),int(lround((40765000000LL-aoff-gran*lat)*.0011105))};
 bool inside=pt.in();if(inside)nodes.emplace(id,pt);
 tt.clear();bool emit=false;while(kv.more()){int k=kv.var();if(!k)break;int v=kv.var();if(inside&&allow.at(k)){tt.emplace_back(k,v);auto& key=dict.at(k);if(key=="tourism"||key=="historic"||key=="traffic_sign"||key=="name"||key=="place"||key=="railway"||key=="highway"||key=="natural"||key=="amenity")emit=true;}}
 if(emit){cout<<"n"<<id<<"\t"<<pt.x<<","<<pt.z<<"\t";tags(tt);}
 }
 }else if(f.n==3||f.n==4){
 while(a.next(f.b)){if(a.n==1)id=a.value;if(a.n==2)ks=a.b;if(a.n==3)vs=a.b;if(a.n==8){if(f.n==3)refs=a.b;else roles=a.b;}if(a.n==9)refs=a.b;if(a.n==10)types=a.b;}
 Tags tt;bool rel=false;
 while(ks.more()){int k=ks.var(),v=vs.var();if(allow.at(k)){tt.emplace_back(k,v);
 if(dict[k]=="type"&&(dict[v]=="multipolygon"||dict[v]=="building"))rel=true;}}
 ll ref=0;
 if(f.n==3){
 vector<Point> xy;bool complete=true;
 while(refs.more()){ref+=refs.zig();auto it=nodes.find(ref);if(it!=nodes.end())xy.push_back(it->second);else complete=false;}
 if(xy.size()<2)continue;
 cout<<"w"<<id<<"\t";for(auto p:xy)cout<<p.x<<","<<p.z<<" ";cout<<"\t";if(!complete)cout<<"cut=yes\t";tags(tt);
 }else if(rel){cout<<"r"<<id<<"\t";while(refs.more()){ref+=refs.zig();ll role=roles.var();ll t=types.var();if(t==1)cout<<dict.at(role)<<":"<<ref<<" ";}cout<<'\t';tags(tt);}
 }
 }
}
string readn(int n){if(n<1||n>34*1024*1024)throw runtime_error("invalid block size");string s(n,0);if(!cin.read(s.data(),n))throw runtime_error("short block");return s;}
Buf bytes(string& s){auto p=(const unsigned char*)s.data();return {p,p+s.size()};}
int main(){
 ios::sync_with_stdio(false);cin.tie(nullptr);nodes.reserve(2200000);unsigned char len[4];int nblocks=0;
 while(cin.read((char*)len,4)){
 auto hs=readn((len[0]<<24)+(len[1]<<16)+(len[2]<<8)+len[3]);Buf h=bytes(hs);Field f;int size=0;string type;
 while(f.next(h)){if(f.n==3)size=f.value;if(f.n==1)type=f.b.str();}
 auto data=readn(size);if(type!="OSMData")continue;
 Buf d=bytes(data),compressed;unsigned long sz=0;
 while(f.next(d)){if(f.n==1)block(f.b);if(f.n==2)sz=f.value;if(f.n==3)compressed=f.b;}
 if(compressed.more()){if(sz>33554432)throw runtime_error("large blob");vector<unsigned char> raw(sz);if(uncompress(raw.data(),&sz,compressed.p,compressed.end-compressed.p)!=Z_OK)throw runtime_error("bad zlib");block({raw.data(),raw.data()+sz});}nblocks++;
 }
 cerr<<nodes.size()<<" nodes within bounds in "<<nblocks<<" blocks\n";
}
