// C++ simulation core for the CGU AI interactive lab.
// Build: clang++ -std=c++17 -O2 -target wasm32-unknown-unknown -nostdlib
//        wasm_sim.cpp -Wl,--no-entry -Wl,--export-all -Wl,--allow-undefined -o sim.wasm
#include <stdint.h>

extern "C" {

static const int CELL_COUNT = 1920, FLOOR_COUNT = 12, LIFT_COUNT = 3, PEOPLE_LIMIT = 150;

struct Event { int tick, kind, a, b; };
struct History { int tick, first, second; };
static int grid[CELL_COUNT], age[CELL_COUNT], hunger[CELL_COUNT], breed[CELL_COUNT], ids[CELL_COUNT];
static int ecoTick, ecoProducers, ecoConsumers, ecoNextId, ecoBirths, ecoEaten, ecoDeaths, ecoAdded, ecoEnded, ecoEndReason;
static uint32_t ecoRng;
static Event ecoEvents[12]; static int ecoEventCount;
static History ecoHistory[180]; static int ecoHistoryCount;

static uint32_t ecoRandom() {
    ecoRng += 0x6d2b79f5u; uint32_t v = ecoRng;
    v = (v ^ (v >> 15)) * (v | 1u); v ^= v + ((v ^ (v >> 7)) * (v | 61u));
    return v ^ (v >> 14);
}
static int ecoRand(int n) { return n <= 0 ? 0 : (int)((ecoRandom() / 4294967296.0) * n); }
static void ecoEvent(int kind, int a, int b) {
    int lim = ecoEventCount < 11 ? ecoEventCount : 11;
    for (int i = lim; i > 0; --i) ecoEvents[i] = ecoEvents[i - 1];
    ecoEvents[0] = {ecoTick, kind, a, b}; if (ecoEventCount < 12) ++ecoEventCount;
}
static void ecoClear(int i) { grid[i] = age[i] = hunger[i] = breed[i] = ids[i] = 0; }
static void ecoInsert(int i, int type) { grid[i] = type; age[i] = hunger[i] = breed[i] = 0; ids[i] = ecoNextId++; }
static int ec_neigh(int cell, int* out, int mode) {
    int row = cell / 80, col = cell % 80, n = 0;
    for (int dr = -1; dr <= 1; ++dr) for (int dc = -1; dc <= 1; ++dc) {
        if (!dr && !dc) continue; int r = row + dr, c = col + dc;
        if (r < 0 || r >= 24 || c < 0 || c >= 80) continue;
        int j = r * 80 + c; if (mode == 0 ? grid[j] == 0 : grid[j] != 2) out[n++] = j;
    }
    return n;
}
static int ecoChoose(int* a, int n) { return n ? a[ecoRand(n)] : -1; }
static int ecoMove(int from, int to) {
    if (to < 0 || to == from) return from;
    grid[to] = grid[from]; age[to] = age[from]; hunger[to] = hunger[from]; breed[to] = breed[from]; ids[to] = ids[from]; ecoClear(from); return to;
}
static void ecoUpdateCounts() {
    ecoProducers = ecoConsumers = 0;
    for (int i = 0; i < CELL_COUNT; ++i) { ecoProducers += grid[i] == 1; ecoConsumers += grid[i] == 2; }
}
static void ecoRecord() {
    if (ecoHistoryCount && ecoHistory[ecoHistoryCount - 1].tick == ecoTick) {
        ecoHistory[ecoHistoryCount - 1] = {ecoTick, ecoProducers, ecoConsumers}; return;
    }
    if (ecoHistoryCount == 180) { for (int i = 1; i < 180; ++i) ecoHistory[i - 1] = ecoHistory[i]; --ecoHistoryCount; }
    ecoHistory[ecoHistoryCount++] = {ecoTick, ecoProducers, ecoConsumers};
}
static void ecoCheckEnd() {
    int reason = (!ecoProducers && !ecoConsumers) ? 1 : (ecoProducers == CELL_COUNT && !ecoConsumers) ? 2 : 0;
    if (reason && (!ecoEnded || ecoEndReason != reason)) ecoEvent(7, reason, 0);
    ecoEnded = reason != 0; ecoEndReason = reason;
}
void ec_reset(int producers, int consumers, int seed) {
    for (int i = 0; i < CELL_COUNT; ++i) grid[i] = age[i] = hunger[i] = breed[i] = ids[i] = 0;
    ecoTick = ecoProducers = ecoConsumers = ecoBirths = ecoEaten = ecoDeaths = ecoAdded = ecoEnded = ecoEndReason = 0;
    ecoNextId = 1; ecoRng = (uint32_t)seed; ecoEventCount = ecoHistoryCount = 0;
    static int cells[CELL_COUNT]; for (int i = 0; i < CELL_COUNT; ++i) cells[i] = i;
    for (int i = CELL_COUNT - 1; i > 0; --i) { int j = ecoRand(i + 1), x = cells[i]; cells[i] = cells[j]; cells[j] = x; }
    if (producers < 0) producers = 0; if (consumers < 0) consumers = 0;
    if (producers + consumers > CELL_COUNT) consumers = CELL_COUNT - producers;
    for (int i = 0; i < producers; ++i) ecoInsert(cells[i], 1);
    for (int i = 0; i < consumers; ++i) ecoInsert(cells[producers + i], 2);
    ecoUpdateCounts(); ecoRecord(); ecoEvent(0, producers, consumers); ecoCheckEnd();
}
void ec_step() {
    ecoUpdateCounts(); ecoCheckEnd(); if (ecoEnded) return;
    static int orderP[CELL_COUNT], orderC[CELL_COUNT], idP[CELL_COUNT], idC[CELL_COUNT];
    int np = 0, nc = 0;
    for (int i = 0; i < CELL_COUNT; ++i) { if (grid[i] == 1) { orderP[np] = i; idP[np++] = ids[i]; } else if (grid[i] == 2) { orderC[nc] = i; idC[nc++] = ids[i]; } }
    for (int i = np - 1; i > 0; --i) { int j = ecoRand(i + 1), x = orderP[i]; orderP[i] = orderP[j]; orderP[j] = x; x = idP[i]; idP[i] = idP[j]; idP[j] = x; }
    for (int i = nc - 1; i > 0; --i) { int j = ecoRand(i + 1), x = orderC[i]; orderC[i] = orderC[j]; orderC[j] = x; x = idC[i]; idC[i] = idC[j]; idC[j] = x; }
    int oldP = ecoProducers, oldC = ecoConsumers; ++ecoTick;
    int births = 0, pBirths = 0, cBirths = 0, eaten = 0, deaths = 0, around[8];
    for (int k = 0; k < np; ++k) {
        int original = orderP[k]; if (grid[original] != 1 || ids[original] != idP[k]) continue;
        int cell = original; ++age[cell]; ++breed[cell]; int n = ec_neigh(cell, around, 0); cell = ecoMove(cell, ecoChoose(around, n));
        if (breed[cell] >= 4) { breed[cell] = 0; n = ec_neigh(cell, around, 0); int child = ecoChoose(around, n); if (child >= 0) { ecoInsert(child, 1); ++births; ++pBirths; } }
    }
    for (int k = 0; k < nc; ++k) {
        int original = orderC[k]; if (grid[original] != 2 || ids[original] != idC[k]) continue;
        int cell = original; ++age[cell]; int n = ec_neigh(cell, around, 1), dest = ecoChoose(around, n);
        int food = dest >= 0 && grid[dest] == 1; if (food) { ecoClear(dest); ++eaten; }
        cell = ecoMove(cell, dest);
        if (food) { hunger[cell] = 0; n = ec_neigh(cell, around, 0); int child = ecoChoose(around, n); if (child >= 0) { ecoInsert(child, 2); ++births; ++cBirths; } }
        else if (++hunger[cell] >= 4) { ecoClear(cell); ++deaths; }
    }
    ecoBirths += births; ecoEaten += eaten; ecoDeaths += deaths; ecoUpdateCounts(); ecoRecord();
    if (pBirths) ecoEvent(1, pBirths, 0); if (eaten) ecoEvent(2, eaten, cBirths); if (deaths) ecoEvent(3, deaths, 0);
    if (oldP && !ecoProducers) ecoEvent(4, 1, 0); if (oldC && !ecoConsumers) ecoEvent(4, 2, 0); ecoCheckEnd();
}
int ec_add(int type, int count, int row, int col) {
    static int freeCells[CELL_COUNT]; int n = 0;
    for (int i = 0; i < CELL_COUNT; ++i) if (!grid[i]) freeCells[n++] = i;
    for (int i = n - 1; i > 0; --i) { int j = ecoRand(i + 1), x = freeCells[i]; freeCells[i] = freeCells[j]; freeCells[j] = x; }
    if (row >= 0 && col >= 0) for (int i = 1; i < n; ++i) {
        int x = freeCells[i], dx = x / 80 - row; if (dx < 0) dx = -dx; int dy = x % 80 - col; if (dy < 0) dy = -dy; int d = dx > dy ? dx : dy;
        int j = i; while (j > 0) { int q = freeCells[j - 1], ax = q / 80 - row; if (ax < 0) ax = -ax; int ay = q % 80 - col; if (ay < 0) ay = -ay; int old = ax > ay ? ax : ay; if (old <= d) break; freeCells[j] = q; --j; } freeCells[j] = x;
    }
    if (count < 0) count = 0; if (count > n) count = n;
    for (int i = 0; i < count; ++i) ecoInsert(freeCells[i], type);
    ecoUpdateCounts(); ecoAdded += count; if (count) { ecoRecord(); ecoEvent(5, type, count); } else ecoEvent(6, 0, 0); ecoCheckEnd(); return count;
}
int ec_get_cell(int i) { return i >= 0 && i < CELL_COUNT ? grid[i] : 0; }
int ec_get_age(int i) { return i >= 0 && i < CELL_COUNT ? age[i] : 0; }
int ec_get_hunger(int i) { return i >= 0 && i < CELL_COUNT ? hunger[i] : 0; }
int ec_get_breed(int i) { return i >= 0 && i < CELL_COUNT ? breed[i] : 0; }
int ec_get_tick() { return ecoTick; } int ec_get_producers() { return ecoProducers; } int ec_get_consumers() { return ecoConsumers; }
int ec_get_added() { return ecoAdded; } int ec_get_births() { return ecoBirths; } int ec_get_eaten() { return ecoEaten; } int ec_get_deaths() { return ecoDeaths; }
int ec_get_ended() { return ecoEnded; } int ec_get_end_reason() { return ecoEndReason; }
int ec_get_event_count() { return ecoEventCount; } int ec_get_event(int i, int field) { if (i < 0 || i >= ecoEventCount) return 0; Event e = ecoEvents[i]; return field == 0 ? e.tick : field == 1 ? e.kind : field == 2 ? e.a : e.b; }
int ec_get_history_count() { return ecoHistoryCount; } int ec_get_history(int i, int field) { if (i < 0 || i >= ecoHistoryCount) return 0; History h = ecoHistory[i]; return field == 0 ? h.tick : field == 1 ? h.first : h.second; }

struct Person { int id, floor, destination, status, lift, waitStarted, stayRemaining, totalWait, arrivedAt, journeys; };
struct Stop { int tick, floor, boarded, exited, duration, direction; };
struct Elevator { int id, floor, from, to, progress, direction, phase, doorRemaining, target, pickupFloor, pickupDirection, usage, distance, passengerCount, passengers[10]; Stop last; };
struct BEvent { int tick, kind, a, b, c, d; };
static Person people[PEOPLE_LIMIT]; static int peopleCount, nextPersonId, buildingTick, autoArrivals;
static Elevator lifts[3]; static int upAssignment[13], downAssignment[13];
static int totalArrived, totalCompleted, totalTrips, totalWait, totalBoardings, totalRemoved, completedWait;
static uint32_t bRng; static BEvent bEvents[12]; static int bEventCount;
void b_step();
static uint32_t bRandom() { uint32_t n = bRng; n ^= n << 13; n ^= n >> 17; n ^= n << 5; bRng = n; return n; }
static int bRand(int lo, int hi) { return lo + (int)((bRandom() / 4294967296.0) * (hi - lo + 1)); }
static void bEvent(int kind, int a, int b, int c = 0, int d = 0) {
    int lim = bEventCount < 11 ? bEventCount : 11; for (int i = lim; i > 0; --i) bEvents[i] = bEvents[i - 1];
    bEvents[0] = {buildingTick, kind, a, b, c, d}; if (bEventCount < 12) ++bEventCount;
}
static int personIndex(int id) { for (int i = 0; i < peopleCount; ++i) if (people[i].id == id) return i; return -1; }
static int bSign(int x) { return (x > 0) - (x < 0); }
static int destination(int floor, int entrance) {
    if (entrance) return bRand(2, 12);
    if (bRandom() / 4294967296.0 < .8) return 1;
    int choices[10], n = 0; for (int f = 2; f <= 11; ++f) if (f != floor) choices[n++] = f; return choices[bRand(0, n - 1)];
}
static int insertPerson(int floor, int dest) {
    if (peopleCount >= PEOPLE_LIMIT || floor < 1 || floor > 12) return 0;
    if (dest < 0) dest = destination(floor, floor == 1); if (dest < 1 || dest > 12 || dest == floor) return 0;
    people[peopleCount++] = {nextPersonId++, floor, dest, 0, -1, buildingTick, 0, 0, buildingTick, 0}; ++totalArrived; return 1;
}
static int requestDirection(Person p) { return bSign(p.destination - p.floor); }
static int riderDirection(Elevator e) {
    for (int k = 0; k < e.passengerCount; ++k) { int i = personIndex(e.passengers[k]); if (i >= 0 && people[i].destination != e.floor) return bSign(people[i].destination - e.floor); }
    return e.direction;
}
static double liftPosition(Elevator e) { return e.phase == 1 ? e.from + (e.to - e.from) * (e.progress / 100.0) : e.floor; }
static int* assignment(int direction) { return direction > 0 ? upAssignment : downAssignment; }
static int canServe(Elevator e, int floor, int direction) {
    if (e.phase == 2 && e.target == floor) return 0;
    if (!e.passengerCount) return e.pickupFloor < 0 || (e.pickupFloor == floor && e.pickupDirection == direction);
    if (riderDirection(e) != direction || (floor - liftPosition(e)) * direction < 0) return 0;
    if (e.passengerCount < 10) return 1;
    for (int k = 0; k < e.passengerCount; ++k) { int i = personIndex(e.passengers[k]); if (i >= 0 && people[i].destination == floor) return 1; }
    return 0;
}
struct Call { int floor, direction, wait, id; };
static int collectCalls(Call* calls) {
    int n = 0; for (int i = 0; i < peopleCount; ++i) if (people[i].status == 0) {
        Person p = people[i]; int d = requestDirection(p), j = 0; while (j < n && (calls[j].floor != p.floor || calls[j].direction != d)) ++j;
        if (j == n) calls[n++] = {p.floor, d, p.waitStarted, p.id}; else if (p.waitStarted < calls[j].wait || (p.waitStarted == calls[j].wait && p.id < calls[j].id)) { calls[j].wait = p.waitStarted; calls[j].id = p.id; }
    }
    for (int i = 1; i < n; ++i) { Call x = calls[i]; int j = i; while (j > 0 && (calls[j-1].wait > x.wait || (calls[j-1].wait == x.wait && calls[j-1].id > x.id))) { calls[j] = calls[j-1]; --j; } calls[j] = x; }
    return n;
}
static void assignCalls() {
    for (int f = 0; f <= 12; ++f) upAssignment[f] = downAssignment[f] = -1;
    Call calls[PEOPLE_LIMIT]; int n = collectCalls(calls);
    for (int i = 0; i < 3; ++i) {
        Elevator& e = lifts[i]; int match = -1;
        for (int k = 0; k < n; ++k) if (calls[k].floor == e.pickupFloor && calls[k].direction == e.pickupDirection) { match = k; break; }
        if (e.passengerCount || match < 0 || assignment(calls[match].direction)[calls[match].floor] != -1) { e.pickupFloor = -1; e.pickupDirection = 0; }
        else assignment(calls[match].direction)[calls[match].floor] = e.id;
    }
    for (int k = 0; k < n; ++k) {
        Call c = calls[k]; int* a = assignment(c.direction); if (a[c.floor] != -1) continue;
        int chosen = -1; double best = 1.0e30;
        for (int i = 0; i < 3; ++i) { Elevator e = lifts[i]; if (!canServe(e, c.floor, c.direction)) continue;
            double score = c.floor == 1 ? e.usage : (liftPosition(e) - c.floor) * (liftPosition(e) - c.floor);
            if (score < best || (score == best && (chosen < 0 || i < chosen))) { best = score; chosen = i; }
        }
        a[c.floor] = chosen; if (chosen >= 0 && !lifts[chosen].passengerCount) { lifts[chosen].pickupFloor = c.floor; lifts[chosen].pickupDirection = c.direction; }
    }
}
static int selectTarget(Elevator e) {
    if (!e.passengerCount) return e.pickupFloor >= 0 && assignment(e.pickupDirection)[e.pickupFloor] == e.id ? e.pickupFloor : -1;
    int direction = riderDirection(e), stops[PEOPLE_LIMIT + 13], n = 0;
    for (int k = 0; k < e.passengerCount; ++k) { int i = personIndex(e.passengers[k]); if (i >= 0) { int f = people[i].destination, yes = (f-e.floor)*direction >= 0, exists=0; for (int z=0;z<n;++z)exists|=stops[z]==f; if(yes&&!exists)stops[n++]=f; } }
    for (int f=1;f<=12;++f) if(assignment(direction)[f]==e.id&&canServe(e,f,direction)){int exists=0;for(int z=0;z<n;++z)exists|=stops[z]==f;if(!exists)stops[n++]=f;}
    if(!n)return -1; int best=stops[0]; for(int i=1;i<n;++i){int a=stops[i]-e.floor,b=best-e.floor;if(a<0)a=-a;if(b<0)b=-b;if(a<b||(a==b&&stops[i]<best))best=stops[i];}return best;
}
static int serviceFloor(int elevatorId) {
    Elevator& e=lifts[elevatorId]; int exited=0;
    for(int k=e.passengerCount-1;k>=0;--k){int i=personIndex(e.passengers[k]);if(i>=0&&people[i].destination==e.floor){int id=e.passengers[k];++people[i].journeys;++totalTrips;
        if(e.floor==1){completedWait+=people[i].totalWait;++totalCompleted;for(int q=i+1;q<peopleCount;++q)people[q-1]=people[q];--peopleCount;}
        else{people[i].status=2;people[i].lift=-1;people[i].stayRemaining=bRand(20,100);}
        for(int q=k+1;q<e.passengerCount;++q)e.passengers[q-1]=e.passengers[q];--e.passengerCount;++exited;(void)id;}}
    if(e.passengerCount)e.direction=riderDirection(e);assignCalls();if(!e.passengerCount&&e.pickupFloor==e.floor)e.direction=e.pickupDirection;
    int waiting[PEOPLE_LIMIT],wn=0,d=e.direction;
    if(d&&assignment(d)[e.floor]==e.id&&canServe(e,e.floor,d))for(int i=0;i<peopleCount;++i)if(people[i].status==0&&people[i].floor==e.floor&&requestDirection(people[i])==d)waiting[wn++]=people[i].id;
    for(int i=1;i<wn;++i){int x=waiting[i],j=i,xi=personIndex(x);while(j>0){int pi=personIndex(waiting[j-1]);if(people[pi].waitStarted<people[xi].waitStarted||(people[pi].waitStarted==people[xi].waitStarted&&waiting[j-1]<x))break;waiting[j]=waiting[j-1];--j;}waiting[j]=x;}
    int boarded=0;for(int k=0;k<wn&&e.passengerCount<10;++k){int i=personIndex(waiting[k]);if(i<0)continue;int waited=buildingTick-people[i].waitStarted;if(waited<0)waited=0;people[i].totalWait+=waited;totalWait+=waited;++totalBoardings;people[i].status=1;people[i].lift=e.id;e.passengers[e.passengerCount++]=people[i].id;++boarded;}
    if(!boarded&&!exited)return 0;if(boarded){e.pickupFloor=-1;e.pickupDirection=0;}int duration=((boarded+exited)*7+9)/10;if(duration<2)duration=2;
    e.phase=2;e.doorRemaining=duration;e.from=e.to=e.floor;e.last={buildingTick,e.floor,boarded,exited,duration,d};bEvent(1,e.id,e.floor,boarded,exited);
    assignCalls();e.target=selectTarget(e);return 1;
}
static void startNextFloor(int i){Elevator& e=lifts[i];int target=selectTarget(e);e.target=target;if(target<0||target==e.floor){e.phase=0;if(!e.passengerCount)e.direction=0;e.from=e.to=e.floor;return;}e.direction=bSign(target-e.floor);e.from=e.floor;e.to=e.floor+e.direction;e.progress=50;e.phase=1;}
void b_reset(int showcase){
    peopleCount=0;nextPersonId=1;buildingTick=0;autoArrivals=1;bRng=1208;totalArrived=totalCompleted=totalTrips=totalWait=totalBoardings=totalRemoved=completedWait=0;bEventCount=0;
    for(int i=0;i<3;++i){lifts[i]={};lifts[i].id=i;lifts[i].floor=lifts[i].from=lifts[i].to=1;lifts[i].pickupFloor=-1;}
    bEvent(0,0,0);if(showcase){for(int i=0;i<50;++i)b_step();bEvent(7,50,0);}
}
void b_step(){
    ++buildingTick;for(int i=0;i<peopleCount;++i)if(people[i].status==2&&--people[i].stayRemaining<=0){people[i].destination=destination(people[i].floor,0);people[i].status=0;people[i].waitStarted=buildingTick;people[i].stayRemaining=0;}
    if(autoArrivals){int requested=bRand(0,2),added=0;for(int i=0;i<requested;++i)added+=insertPerson(1,-1);if(added)bEvent(2,1,added);}
    assignCalls();for(int i=0;i<3;++i){Elevator& e=lifts[i];if(e.phase==2){if(--e.doorRemaining>0)continue;e.doorRemaining=0;e.phase=0;continue;}
        if(e.phase==1){e.floor=e.to;++e.distance;e.usage+=e.passengerCount+3;for(int k=0;k<e.passengerCount;++k){int p=personIndex(e.passengers[k]);if(p>=0)people[p].floor=e.floor;}e.phase=0;serviceFloor(i);continue;}
        if(!serviceFloor(i))startNextFloor(i);}
}
int b_add(int floor,int dest){if(!insertPerson(floor,dest))return 0;int i=peopleCount-1;bEvent(3,people[i].floor,people[i].destination,people[i].id,0);assignCalls();return 1;}
int b_remove(){if(!peopleCount)return 0;int i=bRand(0,peopleCount-1),id=people[i].id;for(int q=i+1;q<peopleCount;++q)people[q-1]=people[q];--peopleCount;
    for(int e=0;e<3;++e){int n=0;for(int k=0;k<lifts[e].passengerCount;++k)if(lifts[e].passengers[k]!=id)lifts[e].passengers[n++]=lifts[e].passengers[k];lifts[e].passengerCount=n;}
    ++totalRemoved;bEvent(5,id,peopleCount);assignCalls();return 1;}
void b_recall(){for(int i=0;i<3;++i){Elevator& e=lifts[i];e.floor=e.from=e.to=1;e.progress=0;e.direction=e.passengerCount?(riderDirection(e)?riderDirection(e):-1):0;e.phase=e.doorRemaining=0;e.target=-1;e.pickupFloor=-1;e.pickupDirection=0;for(int k=0;k<e.passengerCount;++k){int p=personIndex(e.passengers[k]);if(p>=0)people[p].floor=1;}}bEvent(6,0,0);assignCalls();}
void b_set_auto(int value){autoArrivals=value!=0;} int b_get_scenario(){return bEventCount>0&&bEvents[bEventCount-1].kind==7;}
int b_get_tick(){return buildingTick;}int b_get_auto(){return autoArrivals;}int b_get_people_count(){return peopleCount;}
int b_get_person(int i,int field){if(i<0||i>=peopleCount)return 0;Person p=people[i];switch(field){case 0:return p.id;case 1:return p.floor;case 2:return p.destination;case 3:return p.status;case 4:return p.lift;case 5:return p.waitStarted;case 6:return p.stayRemaining;case 7:return p.totalWait;case 8:return p.arrivedAt;default:return p.journeys;}}
int b_get_lift(int i,int field){if(i<0||i>=3)return 0;Elevator e=lifts[i];switch(field){case 0:return e.id;case 1:return e.floor;case 2:return e.from;case 3:return e.to;case 4:return e.progress;case 5:return e.direction;case 6:return e.phase;case 7:return e.doorRemaining;case 8:return e.target;case 9:return e.pickupFloor;case 10:return e.pickupDirection;case 11:return e.usage;case 12:return e.distance;case 13:return e.passengerCount;case 14:return e.last.tick;case 15:return e.last.floor;case 16:return e.last.boarded;case 17:return e.last.exited;case 18:return e.last.duration;default:return e.last.direction;}}
int b_get_lift_passenger(int i,int k){return i>=0&&i<3&&k>=0&&k<lifts[i].passengerCount?lifts[i].passengers[k]:0;}
int b_get_waiting(int floor,int ordinal){for(int i=0;i<peopleCount;++i)if(people[i].status==0&&people[i].floor==floor){if(!ordinal--)return people[i].id;}return 0;}
int b_get_staying(int floor,int ordinal){for(int i=0;i<peopleCount;++i)if(people[i].status==2&&people[i].floor==floor){if(!ordinal--)return people[i].id;}return 0;}
int b_get_total(int field){if(field==0)return totalArrived;if(field==1)return totalCompleted;if(field==2)return totalTrips;if(field==3)return totalWait;if(field==4)return totalBoardings;return totalRemoved;}
int b_get_completed_wait(){return completedWait;}int b_get_event_count(){return bEventCount;}
int b_get_event(int i,int field){if(i<0||i>=bEventCount)return 0;BEvent e=bEvents[i];switch(field){case 0:return e.tick;case 1:return e.kind;case 2:return e.a;case 3:return e.b;case 4:return e.c;default:return e.d;}}
}
