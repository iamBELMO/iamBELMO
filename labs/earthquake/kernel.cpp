#include <cmath>
#include <algorithm>
using V=double __attribute__((vector_size(32)));
extern "C" double score(double *k,double *strength,double *waves,double *out){
 // Story coordinates. M = 0.25 in MN units. Solve for acceleration
 // using Thomas elimination on I + D D^T diag(h).
 V x[24]={},v[24]={},a[24]={},p[25]={},peak[24]={};
 double h[25]={},inv[24],u[25]={};
 for(int i=0;i<24;i++)h[i]=.03+.0001*k[i];
 for(int i=23;i>=0;i--){
 inv[i]=1/(1+(i?2:1)*h[i]-h[i+1]*u[i+1]);
 u[i]=(i?h[i-1]:0)*inv[i];
 }
 for(int t=1;t<=3000;t++){
 for(int i=0;i<24;i++){
 x[i]+=.01*v[i]+.000025*a[i];
 v[i]+=.005*a[i];
 p[i]=4*k[i]*x[i]+6*v[i];
 }
 a[23]=(p[22]-2.*p[23])*inv[23];
 for(int i=22;i>=1;i--)a[i]=(p[i-1]-2.*p[i]+p[i+1]+h[i+1]*a[i+1])*inv[i];
 a[0]=(p[1]-p[0]-__builtin_ia32_loadupd256(waves+4*t)+h[1]*a[1])*inv[0];
 for(int i=0;i<24;i++){
 if(i)a[i]+=u[i]*a[i-1];
 x[i]+=.000025*a[i];v[i]+=.005*a[i];
 peak[i]=__builtin_ia32_maxpd256(peak[i],x[i]*x[i]);
 }
 }
 double worst=0;
 for(int i=0;i<24;i++){
 double mx=0;
 for(int j=0;j<3;j++)mx=std::max(mx,peak[i][j]);
 out[i]=sqrt(mx)/std::min(.0875,strength[i]/k[i]);worst=std::max(worst,out[i]);
 }
 return 1/worst;
}
