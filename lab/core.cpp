// Educational simulation kernel for 程式設計互動實驗室.
// All world state, random draws, population updates, dispatch, and lift movement
// are owned by this C++ module. See README.txt for the exported API.
// Keep the WebAssembly core independent of a bundled C++ runtime so it also
// builds with a stock LLVM wasm target.
typedef unsigned char uint8_t;
typedef unsigned int uint32_t;
typedef unsigned short uint16_t;
namespace {
inline int max(int a,int b){return a>b?a:b;}
inline int min(int a,int b){return a<b?a:b;}
inline int ceilTenth(int v){return (v+9)/10;}
inline int abs(int a){return a<0?-a:a;}
inline void zero(void*p,unsigned long n){auto*b=(unsigned char*)p;while(n--)*b++=0;}
template<class T>void copy(T*dst,const T*src,int n){for(int i=0;i<n;i++)dst[i]=src[i];}
}

namespace {
constexpr int ROWS=24, COLS=80, CELLS=ROWS*COLS, MAX_PEOPLE=150;
constexpr int NMAX=MAX_PEOPLE+8, FLOORS=12, LIFTS=3;
uint32_t seed=0xC06125u;
uint32_t rng(){ seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return seed; }
int random(int n){return n>0?int(rng()%unsigned(n)):0;}
int range(int a,int b){return a+random(b-a+1);}
enum {EMPTY=0,PLANT=1,CONSUMER=2};
struct Cell{uint8_t type,breed,hunger;uint16_t age;}; Cell world[CELLS];
struct Sample{int p=0,c=0;}; Sample history[181];int histCount=0;
struct Event{int kind=0,a=0,b=0,c=0,t=0;};Event ecoEvents[12];int ecoEventCount=0;
int ecoTime=0,plants=0,consumers=0,births=0,eaten=0,starved=0;
int ecoTerminal=0,ecoRunning=0,ecoSpeed=1,ecoInitialP=400,ecoInitialC=140;
int gridEnabled=1,symbolsEnabled=0;
int ecoOrder[CELLS],ecoMark[CELLS];
struct Person{int id,origin,dest,state,floor,waitSince,waitTotal,stay,departWait,journeys;};
Person people[NMAX];int peopleCount=0,nextId=1;
struct Lift{int floor=1,dir=0,capacity=0,stage=0,timer=0,distance=0,moves=0,lastFloor=0,lastIn=0,lastOut=0,lastKind=0,dispatchFloor=0,dispatchDir=0,used=0;int ids[MAX_PEOPLE];};Lift lifts[LIFTS];
// State: 0 resident, 1 waiting, 2 riding.
int autoFlow=0,liftRunning=0,liftSpeed=1,liftTime=0,departed=0,boards=0,totalWait=0,departWaitSum=0,recalls=0,liftEventsDropped=0,personSlots=0;
Event liftEvents[24];int liftEventCount=0;
int occupant[FLOORS],qSize[FLOORS],queues[FLOORS][MAX_PEOPLE],queueMark[NMAX];
int floorEventCounter=0;
int ecoHeadlineEvents[12];
void ecoEvent(int k,int a,int b,int c=0){if(ecoEventCount==12){for(int i=1;i<12;i++)ecoEvents[i-1]=ecoEvents[i];ecoEventCount--;}ecoEvents[ecoEventCount++]={k,a,b,c,ecoTime};}
void liftEvent(int k,int a,int b,int c=0){if(liftEventCount==24){for(int i=1;i<24;i++)liftEvents[i-1]=liftEvents[i];liftEventCount--;liftEventsDropped++;}liftEvents[liftEventCount++]={k,a,b,c,liftTime};}
int neighbors(int i,int out[8]){int r=i/COLS,c=i%COLS,n=0;for(int dr=-1;dr<=1;dr++)for(int dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;int rr=r+dr,cc=c+dc;if(rr>=0&&rr<ROWS&&cc>=0&&cc<COLS)out[n++]=rr*COLS+cc;}return n;}
int emptyNeighbors(int i,int out[8]){int all[8],n=neighbors(i,all),m=0;for(int j=0;j<n;j++)if(!world[all[j]].type)out[m++]=all[j];return m;}
int place(int type){if(plants+consumers>=CELLS)return-1;int start=random(CELLS);for(int k=0;k<CELLS;k++){int i=(start+k)%CELLS;if(!world[i].type){world[i]=Cell{uint8_t(type),0,0};if(type==PLANT)plants++;else consumers++;return i;}}return-1;}
int popCount(){return plants+consumers;}
void snapshot(){if(histCount<181)histCount++;for(int i=histCount-1;i>0;i--)history[i]=history[i-1];history[0]={plants,consumers};}
void clearEco(){zero(world,sizeof(world));ecoTime=plants=consumers=births=eaten=starved=ecoTerminal=ecoRunning=0;ecoEventCount=histCount=0;}
void resetEco(int p,int c,uint32_t newSeed){static uint32_t serial=0xC06125u;seed=newSeed?newSeed:(serial+=0x9e3779b9u);if(!newSeed)seed^=seed>>16;ecoInitialP=max(0,min(CELLS,p));ecoInitialC=max(0,min(CELLS-ecoInitialP,c));clearEco();for(int i=0;i<ecoInitialP;i++)place(PLANT);for(int i=0;i<ecoInitialC;i++)place(CONSUMER);snapshot();ecoEvent(10,plants,consumers);if(plants==CELLS){ecoTerminal=2;ecoEvent(6,0,0);}}
int isOccupiedOnce(int index,int type){return world[index].type==type;}
void movePlants(){int n=plants,j=0;for(int i=0;i<CELLS;i++)if(world[i].type==PLANT)ecoOrder[j++]=i;for(int i=n-1;i>0;i--){int k=random(i+1),v=ecoOrder[i];ecoOrder[i]=ecoOrder[k];ecoOrder[k]=v;}zero(ecoMark,sizeof(ecoMark));for(int k=0;k<n;k++)ecoMark[ecoOrder[k]]=1;for(int k=0;k<n;k++){int old=ecoOrder[k];if(!world[old].type||world[old].type!=PLANT)continue;world[old].breed++;if(world[old].age<65535)world[old].age++;int options[8],m=emptyNeighbors(old,options);if(m){int dest=options[random(m)];world[dest]=world[old];world[old]=Cell{};old=dest;}if(world[old].breed>=4){int spaces[8],m2=emptyNeighbors(old,spaces);world[old].breed=0;if(m2){int dst=spaces[random(m2)];world[dst]=Cell{PLANT,0,0,0};plants++;births++;ecoEvent(1,dst/COLS,dst%COLS);}}}}
void moveConsumers(){int n=consumers,j=0;for(int i=0;i<CELLS;i++)if(world[i].type==CONSUMER)ecoOrder[j++]=i;for(int i=n-1;i>0;i--){int k=random(i+1),v=ecoOrder[i];ecoOrder[i]=ecoOrder[k];ecoOrder[k]=v;}for(int k=0;k<n;k++){int old=ecoOrder[k];if(world[old].type!=CONSUMER)continue;world[old].hunger++;if(world[old].age<65535)world[old].age++;int adjacent[8],m=neighbors(old,adjacent),targets[8],t=0;for(int j2=0;j2<m;j2++)if(!world[adjacent[j2]].type||world[adjacent[j2]].type==PLANT)targets[t++]=adjacent[j2];if(t){int dest=targets[random(t)];if(world[dest].type==PLANT){world[dest]=world[old];world[old]=Cell{};old=dest;world[old].hunger=0;plants--;eaten++;ecoEvent(2,old/COLS,old%COLS);int spaces[8],s=emptyNeighbors(old,spaces);if(s){int dst=spaces[random(s)];world[dst]=Cell{CONSUMER,0,0,0};consumers++;births++;ecoEvent(3,dst/COLS,dst%COLS);}}else{world[dest]=world[old];world[old]=Cell{};old=dest;}}if(world[old].type==CONSUMER&&world[old].hunger>=4){world[old]=Cell{};consumers--;starved++;ecoEvent(4,old/COLS,old%COLS);}}}
void stepEco(){if(ecoTerminal)return;ecoTime++;movePlants();moveConsumers();if(popCount()==0){ecoTerminal=1;ecoEvent(5,0,0);ecoRunning=0;}else if(plants==CELLS){ecoTerminal=2;ecoEvent(6,0,0);ecoRunning=0;}snapshot();}
int floorLabel(int floor){return floor==10?10:floor==11?11:floor==12?12:floor;}
int newPerson(int from,int to,int initialStay){if(peopleCount>=MAX_PEOPLE)return-1;if(from<1||from>FLOORS||to<1||to>FLOORS||from==to)return-1;int ix=-1;for(int i=0;i<personSlots;i++)if(people[i].state<0){ix=i;break;}if(ix<0){if(personSlots>=MAX_PEOPLE)return-1;ix=personSlots++;}peopleCount++;Person p{};p.id=nextId++;p.origin=from;p.dest=to;p.state=0;p.floor=from;p.waitSince=-1;p.stay=initialStay?range(20,100):0;p.departWait=0;people[ix]=p;return ix;}
int eligible(Person&p,int floor,int dir){return p.state==1&&p.floor==floor&&(dir==0|| (dir>0&&p.dest>floor)||(dir<0&&p.dest<floor));}
int residentCount(int f){int n=0;for(int i=0;i<personSlots;i++)if(people[i].state==0&&people[i].floor==f)n++;return n;}
int queueHasDir(int floor,int dir){for(int j=0;j<qSize[floor];j++){Person&p=people[queues[floor][j]];if((p.dest>floor?1:-1)==dir)return 1;}return 0;}
void makeCall(int floor,int dir){if(!queueHasDir(floor,dir))return;for(int l=0;l<LIFTS;l++)if(lifts[l].dispatchFloor==floor&&lifts[l].dispatchDir==dir)return;int best=-1,bestScore=0x7fffffff;for(int l=0;l<LIFTS;l++){Lift&e=lifts[l];if(e.stage==1&&e.dispatchFloor)continue;if(e.stage==2&&e.capacity>=10)continue;int distance=abs(e.floor-floor);if(e.capacity>0){int travel=e.dir;if(travel!=dir||(floor-e.floor)*dir<0)continue;distance+=10;}int score=floor==1?e.used:distance;if(score<bestScore){bestScore=score;best=l;}}if(best<0)return;Lift&e=lifts[best];if(e.capacity>0){if(e.stage==2)e.stage=1;liftEvent(2,floor,best,dir);return;}e.stage=1;e.dispatchFloor=floor;e.dispatchDir=dir;e.dir=(e.floor==floor?dir:(floor>e.floor?1:-1));liftEvent(2,floor,best,dir);}
void refreshCalls(){for(int f=1;f<=FLOORS;f++)if(qSize[f]&&!occupant[f]){makeCall(f,+1);makeCall(f,-1);}}
int removePassenger(int id){for(int f=1;f<=FLOORS;f++)for(int j=0;j<qSize[f];j++)if(queues[f][j]==id){for(int k=j+1;k<qSize[f];k++)queues[f][k-1]=queues[f][k];qSize[f]--;people[id].state=-1;return 1;}for(int l=0;l<LIFTS;l++){Lift&e=lifts[l];for(int j=0;j<e.capacity;j++)if(e.ids[j]==id){for(int k=j+1;k<e.capacity;k++)e.ids[k-1]=e.ids[k];e.capacity--;people[id].state=-1;return 2;}}for(int i=0;i<personSlots;i++)if(people[i].id==id&&people[i].state==0){people[i].state=-1;return 3;}return 0;}
void finishJourney(int id,int f){Person&p=people[id];departWaitSum+=p.waitTotal;departed++;peopleCount--;p.state=-1;}
void arriveStayEnds(int floor){for(int i=0;i<personSlots;i++){Person&p=people[i];if(p.state!=0||p.floor!=floor||p.stay<=0)continue;if(--p.stay>0)continue;if(random(5)==0){int dest=range(1,FLOORS);if(dest==floor)dest=dest==FLOORS?1:dest+1;p.origin=floor;p.dest=dest;p.state=1;p.waitSince=liftTime;qSize[floor]++;queues[floor][qSize[floor]-1]=i;liftEvent(1,floor,dest,p.id);}else{p.dest=1;if(floor==1){finishJourney(i,floor);liftEvent(8,floor,p.id);continue;}p.origin=floor;p.state=1;p.waitSince=liftTime;qSize[floor]++;queues[floor][qSize[floor]-1]=i;liftEvent(1,floor,1,p.id);}}}
void unload(Lift&e,int li){int out=0;for(int j=0;j<e.capacity;){int id=e.ids[j];if(people[id].dest!=e.floor){j++;continue;}Person&p=people[id];for(int k=j+1;k<e.capacity;k++)e.ids[k-1]=e.ids[k];e.capacity--;out++;if(p.dest==1&&p.origin!=1){finishJourney(id,e.floor);liftEvent(8,e.floor,p.id);}else{p.state=0;p.floor=e.floor;p.stay=range(20,100);p.departWait=0;liftEvent(7,e.floor,p.id,p.stay);}}e.lastOut=out;}
void load(Lift&e,int li){int count=0,dir=e.dir;int n=qSize[e.floor],kept=0;int next[MAX_PEOPLE];for(int j=0;j<n;j++){int id=queues[e.floor][j];Person&p=people[id];int wanted=p.dest>e.floor?1:-1;if(e.capacity<10&&(dir==0||wanted==dir)){p.state=2;p.waitTotal+=liftTime-p.waitSince;p.departWait+=liftTime-p.waitSince;totalWait+=liftTime-p.waitSince;boards++;e.ids[e.capacity++]=id;count++;if(dir==0)dir=wanted;liftEvent(3,e.floor,id,e.capacity);}else next[kept++]=id;}copy(queues[e.floor],next,kept);qSize[e.floor]=kept;e.dir=dir;e.lastIn=count;}
void stopAtFloor(Lift&e,int li,int recalled){unload(e,li);load(e,li);e.moves=max(2,ceilTenth((e.lastIn+e.lastOut)*7));if(recalled){e.stage=3;e.lastKind=3;}else{e.stage=2;e.timer=e.moves;e.lastKind=1;}e.lastFloor=e.floor;liftEvent(4,li,e.floor,e.lastIn*100+e.lastOut);}
void moveLift(Lift&e,int li){if(e.stage==0)return;if(e.stage==2){if(--e.timer>0)return;e.lastKind=1;e.stage=e.capacity||e.dispatchFloor?1:0;if(!e.dispatchFloor&&!e.capacity)e.dir=0;if(e.stage==0)return;}
if(e.stage==1&&e.dispatchFloor&&e.floor==e.dispatchFloor){e.dispatchFloor=0;stopAtFloor(e,li,0);return;}
if(e.capacity){int target=0,ref=e.floor;for(int j=0;j<e.capacity;j++){int d=people[e.ids[j]].dest;if(!target||(e.dir>0?d<target:d>target))target=d;}if(target)e.dir=target>ref?1:-1;else if(e.dispatchFloor)e.dir=(e.dispatchFloor>ref?1:-1);}
if(e.stage!=1)return;if(++e.timer<2)return;e.timer=0;
int nextFloor=e.floor+e.dir;if(nextFloor<1||nextFloor>FLOORS){e.stage=0;e.dir=0;return;}e.floor=nextFloor;e.distance++;e.used+=e.capacity+3;e.moves++;liftEvent(5,li,e.floor,e.capacity);int shouldStop=0;for(int j=0;j<e.capacity;j++)if(people[e.ids[j]].dest==e.floor)shouldStop=1;if((e.capacity&&shouldStop)||(e.dispatchFloor==e.floor)||(qSize[e.floor]&&queueHasDir(e.floor,e.dir))){stopAtFloor(e,li,0);}}
void stepLift(){liftTime++;zero(occupant,sizeof(occupant));for(int l=0;l<LIFTS;l++)if(lifts[l].stage&&lifts[l].floor>=1)occupant[lifts[l].floor]++;for(int f=1;f<=FLOORS;f++)arriveStayEnds(f);if(autoFlow){int added=random(3);for(int i=0;i<added&&peopleCount<MAX_PEOPLE;i++){int d=range(2,FLOORS),id=newPerson(1,d,0);if(id<0)continue;people[id].state=1;people[id].waitSince=liftTime;qSize[1]++;queues[1][qSize[1]-1]=id;liftEvent(6,d,people[id].id);}}
for(int l=0;l<LIFTS;l++)moveLift(lifts[l],l);refreshCalls();zero(occupant,sizeof(occupant));for(int l=0;l<LIFTS;l++)if(lifts[l].stage)occupant[lifts[l].floor]++;}
void resetLift(int classSeed){seed=uint32_t(classSeed?0xE1E7A0u:0xBEAC0u);liftTime=departed=boards=totalWait=departWaitSum=recalls=peopleCount=personSlots=0;nextId=1;liftEventCount=liftEventsDropped=0;zero(lifts,sizeof(lifts));zero(queues,sizeof(queues));zero(qSize,sizeof(qSize));autoFlow=0;liftRunning=0;for(int l=0;l<LIFTS;l++){lifts[l].floor=1;lifts[l].lastFloor=1;}if(classSeed){for(int i=0;i<8;i++){int dest=range(2,FLOORS),id=newPerson(1,dest,0);people[id].state=1;people[id].waitSince=0;qSize[1]++;queues[1][qSize[1]-1]=id;liftEvent(1,1,dest,people[id].id);}refreshCalls();for(int t=0;t<50;t++)stepLift();liftRunning=0;liftEvent(10,50,peopleCount);}else{liftEvent(10,0,0);}}
}

extern "C" {
void eco_reset(int p,int c,int s){resetEco(p,c,uint32_t(s));}
void eco_toggle(){ecoRunning=!ecoRunning&&!ecoTerminal;}
void eco_step(){stepEco();}
void eco_set_speed(int s){ecoSpeed=max(1,min(10,s));}
int eco_get_speed(){return ecoSpeed;}int eco_get_running(){return ecoRunning;}int eco_get_terminal(){return ecoTerminal;}int eco_get_time(){return ecoTime;}int eco_get_plants(){return plants;}int eco_get_consumers(){return consumers;}int eco_get_births(){return births;}int eco_get_eaten(){return eaten;}int eco_get_starved(){return starved;}int eco_get_capacity(){return CELLS;}int eco_get_cell(int i){return i>=0&&i<CELLS?int(world[i].type):-1;}int eco_get_breed(int i){return i>=0&&i<CELLS?int(world[i].breed):0;}int eco_get_hunger(int i){return i>=0&&i<CELLS?int(world[i].hunger):0;}int eco_get_age(int i){return i>=0&&i<CELLS?int(world[i].age):0;}int eco_get_grid(){return gridEnabled;}int eco_get_symbols(){return symbolsEnabled;}void eco_set_grid(int v){gridEnabled=v;}void eco_set_symbols(int v){symbolsEnabled=v;}int eco_get_hist_count(){return histCount;}int eco_get_hist(int i,int t){if(i<0||i>=histCount)return 0;return t==0?history[histCount-1-i].p:history[histCount-1-i].c;}int eco_get_events(){return ecoEventCount;}int eco_get_event(int i,int t){if(i<0||i>=ecoEventCount)return 0;Event&e=ecoEvents[ecoEventCount-1-i];return t==0?e.kind:t==1?e.a:t==2?e.b:t==3?e.c:e.t;}
int eco_add(int type,int n){int done=0;while(done<n&&place(type))done++;if(done){ecoTerminal=0;ecoEvent(11,type,done);}return done;}
int eco_click(int index,int type){if(index<0||index>=CELLS||world[index].type)return 0;world[index]=Cell{uint8_t(type),0,0,0};if(type==PLANT)plants++;else consumers++;ecoTerminal=0;ecoEvent(11,type,1);return 1;}
void lift_reset(int scenario){resetLift(scenario);}
void lift_toggle(){liftRunning=!liftRunning;}void lift_step(){stepLift();}void lift_set_speed(int s){liftSpeed=max(1,min(10,s));}int lift_get_speed(){return liftSpeed;}int lift_get_running(){return liftRunning;}int lift_get_time(){return liftTime;}
int lift_get_total(){return peopleCount;}int lift_get_waiting(){int n=0;for(int f=1;f<=FLOORS;f++)n+=qSize[f];return n;}int lift_get_riding(){int n=0;for(int l=0;l<LIFTS;l++)n+=lifts[l].capacity;return n;}int lift_get_staying(){return max(0,peopleCount-lift_get_waiting()-lift_get_riding());}int lift_get_boards(){return boards;}int lift_get_total_wait(){return totalWait;}int lift_get_departed(){return departed;}int lift_get_average_wait(){return boards?totalWait/boards:0;}int lift_get_average_wait_x10(){return boards?totalWait*10/boards:0;}int lift_get_departed_average(){return departed?departWaitSum/departed:0;}int lift_get_floor_count(int f,int kind){if(f<1||f>FLOORS)return 0;return kind==0?qSize[f]:residentCount(f);}int lift_get_auto(){return autoFlow;}void lift_set_auto(int v){autoFlow=v!=0;}int lift_add(int from,int dest,int randomDest){if(peopleCount>=MAX_PEOPLE)return 0;if(dest<1||dest>FLOORS||dest==from||randomDest){int d=range(1,FLOORS-1);if(d>=from)d++;dest=d;}int ix=newPerson(from,dest,0);if(ix<0)return 0;Person&p=people[ix];p.state=1;p.waitSince=liftTime;qSize[from]++;queues[from][qSize[from]-1]=ix;liftEvent(1,from,dest,p.id);refreshCalls();return p.id;}int lift_add_auto(int dest,int randomDest){return lift_add(1,dest,randomDest);}int lift_remove(){for(int f=1;f<=FLOORS;f++)if(qSize[f]){int id=queues[f][0];removePassenger(id);peopleCount--;liftEvent(9,f,1);return 1;}for(int i=0;i<personSlots;i++)if(people[i].state==0){int floor=people[i].floor;removePassenger(people[i].id);peopleCount--;liftEvent(9,floor,1);return 1;}return 0;}void lift_recall(){recalls++;for(int l=0;l<LIFTS;l++){Lift&e=lifts[l];int distance=e.floor-1;e.moves+=distance;e.distance+=distance;e.used+=distance*(e.capacity+3);e.floor=1;e.lastFloor=1;e.lastKind=3;e.timer=0;e.dispatchFloor=e.capacity?1:0;e.dispatchDir=1;e.dir=e.capacity?1:0;e.stage=e.capacity?1:0;}liftEvent(12,recalls,peopleCount);}
int lift_get_position(int l){return l>=0&&l<LIFTS?lifts[l].floor:0;}int lift_get_dir(int l){return l>=0&&l<LIFTS?lifts[l].dir:0;}int lift_get_capacity(int l){return l>=0&&l<LIFTS?lifts[l].capacity:0;}int lift_get_used(int l){return l>=0&&l<LIFTS?lifts[l].used:0;}int lift_get_distance(int l){return l>=0&&l<LIFTS?lifts[l].distance:0;}int lift_get_stage(int l){return l>=0&&l<LIFTS?lifts[l].stage:0;}int lift_get_motion_phase(int l){return l>=0&&l<LIFTS&&lifts[l].stage==1?lifts[l].timer%2:0;}int lift_get_stop_floor(int l){return l>=0&&l<LIFTS?lifts[l].lastFloor:0;}int lift_get_stop_in(int l){return l>=0&&l<LIFTS?lifts[l].lastIn:0;}int lift_get_stop_out(int l){return l>=0&&l<LIFTS?lifts[l].lastOut:0;}int lift_get_car_id(int l,int j){return l>=0&&l<LIFTS&&j>=0&&j<lifts[l].capacity?people[lifts[l].ids[j]].id:0;}int lift_get_wait_id(int f,int j){return f>=1&&f<=FLOORS&&j>=0&&j<qSize[f]?people[queues[f][j]].id:0;}int lift_get_event_count(){return liftEventCount;}int lift_get_event(int i,int t){if(i<0||i>=liftEventCount)return 0;Event&e=liftEvents[liftEventCount-1-i];return t==0?e.kind:t==1?e.a:t==2?e.b:t==3?e.c:e.t;}
}
