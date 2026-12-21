#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct{float z;int i;}N; static N*H;static int hn;
static void push(float z,int i){int k=hn++;while(k){int p=(k-1)/2;if(H[p].z<=z)break;H[k]=H[p];k=p;}H[k].z=z;H[k].i=i;}
static N pop(){N r=H[0],l=H[--hn];int k=0;for(;;){int c=2*k+1;if(c>=hn)break;if(c+1<hn&&H[c+1].z<H[c].z)c++;if(H[c].z>=l.z)break;H[k]=H[c];k=c;}H[k]=l;return r;}
/* one implicit stream-power step, priority-flood routing; fx = fixed base level */
void step(float*h,const unsigned char*fx,int n,float cell,float K,float tal){
 int M=n*n;H=malloc(sizeof(N)*(M+4));hn=0;int*rc=malloc(M*4),*od=malloc(M*4);unsigned char*v=calloc(M,1);float*A=malloc(M*4),*w=malloc(M*4),*L=malloc(M*4);int c=0;
 for(int i=0;i<M;i++){int x=i%n,y=i/n;A[i]=cell*cell;w[i]=h[i];if(fx[i]||x==0||y==0||x==n-1||y==n-1){v[i]=1;rc[i]=i;push(h[i],i);}}
 int d[8]={-1,1,-n,n,-n-1,-n+1,n-1,n+1};
 while(hn){N q=pop();int i=q.i;od[c++]=i;int x=i%n,y=i/n;for(int k=0;k<8;k++){int j=i+d[k];int X=x+(k==0||k==4||k==6?-1:k==1||k==5||k==7?1:0),Y=y+(k==2||k==4||k==5?-1:k==3||k==6||k==7?1:0);if(X<0||Y<0||X>=n||Y>=n||v[j])continue;v[j]=1;rc[j]=i;L[j]=k<4?cell:cell*1.4142f;w[j]=fmaxf(h[j],q.z+1e-4f);push(w[j],j);}}
 /* steepest receiver on the filled surface */
 for(int i=0;i<M;i++)if(rc[i]!=i){int x=i%n,y=i/n;float b=0;for(int k=0;k<8;k++){int X=x+(k==0||k==4||k==6?-1:k==1||k==5||k==7?1:0),Y=y+(k==2||k==4||k==5?-1:k==3||k==6||k==7?1:0);if(X<0||Y<0||X>=n||Y>=n)continue;int j=i+d[k];float l=k<4?cell:cell*1.4142f,s=(w[i]-w[j])/l;if(s>b){b=s;rc[i]=j;L[i]=l;}}}
 for(int k=c-1;k>=0;k--){int i=od[k];if(rc[i]!=i)A[rc[i]]+=A[i];}
 for(int k=0;k<c;k++){int i=od[k];if(rc[i]==i)continue;float hr=h[rc[i]],F=K*powf(A[i],.45f)/L[i];float z=(h[i]+F*hr)/(1+F);if(h[i]<hr)z=h[i];if(z>hr+tal*L[i])z=hr+tal*L[i];h[i]=z;}
 free(H);free(rc);free(od);free(v);free(A);free(w);free(L);}
