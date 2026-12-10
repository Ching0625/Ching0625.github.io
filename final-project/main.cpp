#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <limits>
#include <numeric>
#include <random>
#include <string>
#include <thread>
#include <vector>

#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#endif

using namespace std;

// CGU AI Programming Studio — C++17 terminal edition
// Two rule-based simulations implemented with functions, arrays and loops.
constexpr int ROWS = 24, COLS = 80, CELLS = ROWS * COLS;
constexpr int FLOORS = 12, LIFTS = 3, LIFT_CAPACITY = 10, PEOPLE_LIMIT = 150;

struct EcoState {
    int tick = 0, producerCount = 0, consumerCount = 0, nextId = 1;
    int births = 0, eaten = 0, deaths = 0;
    bool ended = false;
    string endReason;
    array<int, CELLS> grid{}, age{}, hunger{}, breed{}, ids{};
    uint32_t rng = 2026;
    vector<string> events;
};

struct Person {
    int id = 0, floor = 1, destination = 1, status = 0, lift = -1;
    int waitStarted = 0, stayRemaining = 0, totalWait = 0, journeys = 0;
};

struct LastStop { int floor = 0, boarded = 0, exited = 0, duration = 0; };
struct Lift {
    int id = 0, floor = 1, direction = 0, phase = 0, doorRemaining = 0;
    int from = 1, to = 1, target = -1, pickupFloor = -1, pickupDirection = 0;
    int usage = 0, distance = 0;
    vector<int> passengers;
    LastStop lastStop;
};

struct BuildingState {
    int tick = 0, nextPersonId = 1;
    bool autoArrivals = true;
    uint32_t rng = 1208;
    array<Person, PEOPLE_LIMIT> people{};
    int peopleCount = 0;
    array<Lift, LIFTS> lifts{};
    array<int, FLOORS + 1> upAssignment{}, downAssignment{};
    int completed = 0, boardings = 0, totalWait = 0, completedWait = 0;
    vector<string> events;
};

uint32_t ecoRandom(EcoState& s) {
    s.rng += 0x6d2b79f5u;
    uint32_t v = s.rng;
    v = (v ^ (v >> 15)) * (v | 1u);
    v ^= v + ((v ^ (v >> 7)) * (v | 61u));
    return v ^ (v >> 14);
}
double ecoUnit(EcoState& s) { return ecoRandom(s) / 4294967296.0; }
int ecoPick(EcoState& s, const vector<int>& choices) {
    return choices.empty() ? -1 : choices[min((size_t)(ecoUnit(s) * choices.size()), choices.size() - 1)];
}
void ecoEvent(EcoState& s, const string& message) {
    s.events.insert(s.events.begin(), "t=" + to_string(s.tick) + "  " + message);
    if (s.events.size() > 8) s.events.pop_back();
}
void ecoCounts(EcoState& s) {
    s.producerCount = s.consumerCount = 0;
    for (int type : s.grid) { if (type == 1) ++s.producerCount; else if (type == 2) ++s.consumerCount; }
}
void ecoInsert(EcoState& s, int cell, int type) {
    s.grid[cell] = type; s.age[cell] = s.hunger[cell] = s.breed[cell] = 0; s.ids[cell] = s.nextId++;
}
vector<int> neighbors(int index) {
    vector<int> result;
    int r = index / COLS, c = index % COLS;
    for (int dr = -1; dr <= 1; ++dr) for (int dc = -1; dc <= 1; ++dc) {
        if (!dr && !dc) continue;
        int nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) result.push_back(nr * COLS + nc);
    }
    return result;
}
vector<int> ecoEmptyNeighbors(EcoState& s, int index) {
    vector<int> out;
    for (int cell : neighbors(index)) if (!s.grid[cell]) out.push_back(cell);
    return out;
}
void ecoClear(EcoState& s, int cell) {
    s.grid[cell] = s.age[cell] = s.hunger[cell] = s.breed[cell] = s.ids[cell] = 0;
}
int ecoMove(EcoState& s, int from, int to) {
    if (to < 0 || from == to) return from;
    s.grid[to] = s.grid[from]; s.age[to] = s.age[from]; s.hunger[to] = s.hunger[from];
    s.breed[to] = s.breed[from]; s.ids[to] = s.ids[from]; ecoClear(s, from);
    return to;
}
void ecoCheckEnd(EcoState& s) {
    string reason;
    if (!s.producerCount && !s.consumerCount) reason = "empty";
    else if (s.producerCount == CELLS && !s.consumerCount) reason = "full";
    if (!reason.empty() && (!s.ended || reason != s.endReason))
        ecoEvent(s, reason == "empty" ? "所有生物已消失，模擬結束。" : "生產者佔滿全部 1,920 格，模擬結束。");
    s.ended = !reason.empty(); s.endReason = reason;
}
void resetEco(EcoState& s, int producers, int consumers) {
    s = EcoState{}; s.rng = 2026;
    vector<int> cells(CELLS); iota(cells.begin(), cells.end(), 0);
    for (int i = CELLS - 1; i > 0; --i) swap(cells[i], cells[(size_t)(ecoUnit(s) * (i + 1))]);
    for (int i = 0; i < producers; ++i) ecoInsert(s, cells[i], 1);
    for (int i = 0; i < consumers; ++i) ecoInsert(s, cells[producers + i], 2);
    ecoCounts(s); ecoEvent(s, "放入 " + to_string(producers) + " 隻生產者與 " + to_string(consumers) + " 隻消費者。");
    ecoCheckEnd(s);
}
void stepEco(EcoState& s) {
    ecoCounts(s); ecoCheckEnd(s); if (s.ended) return;
    int oldP = s.producerCount, oldC = s.consumerCount;
    vector<pair<int,int>> producers, consumers;
    for (int i = 0; i < CELLS; ++i) {
        if (s.grid[i] == 1) producers.push_back({i, s.ids[i]});
        else if (s.grid[i] == 2) consumers.push_back({i, s.ids[i]});
    }
    auto shuffleState = [&](auto& list) {
        for (int i = (int)list.size() - 1; i > 0; --i) swap(list[i], list[(size_t)(ecoUnit(s) * (i + 1))]);
    };
    shuffleState(producers); shuffleState(consumers);
    ++s.tick; int births = 0, producerBirths = 0, consumerBirths = 0, eaten = 0, deaths = 0;
    for (auto [original, id] : producers) {
        if (s.grid[original] != 1 || s.ids[original] != id) continue;
        int cell = original; ++s.age[cell]; ++s.breed[cell];
        cell = ecoMove(s, cell, ecoPick(s, ecoEmptyNeighbors(s, cell)));
        if (s.breed[cell] >= 4) {
            s.breed[cell] = 0; int child = ecoPick(s, ecoEmptyNeighbors(s, cell));
            if (child >= 0) { ecoInsert(s, child, 1); ++births; ++producerBirths; }
        }
    }
    for (auto [original, id] : consumers) {
        if (s.grid[original] != 2 || s.ids[original] != id) continue;
        int cell = original; ++s.age[cell]; vector<int> targets;
        for (int n : neighbors(cell)) if (s.grid[n] != 2) targets.push_back(n);
        int destination = ecoPick(s, targets); bool foundFood = destination >= 0 && s.grid[destination] == 1;
        if (foundFood) { ecoClear(s, destination); ++eaten; }
        cell = ecoMove(s, cell, destination);
        if (foundFood) {
            s.hunger[cell] = 0;
            int child = ecoPick(s, ecoEmptyNeighbors(s, cell));
            if (child >= 0) { ecoInsert(s, child, 2); ++births; ++consumerBirths; }
        } else if (++s.hunger[cell] >= 4) { ecoClear(s, cell); ++deaths; }
    }
    s.births += births; s.eaten += eaten; s.deaths += deaths; ecoCounts(s);
    if (producerBirths) ecoEvent(s, "生產者繁殖：新增 " + to_string(producerBirths) + " 隻。");
    if (eaten) ecoEvent(s, "消費者吃掉 " + to_string(eaten) + " 隻生產者，繁殖 " + to_string(consumerBirths) + " 隻。");
    if (deaths) ecoEvent(s, to_string(deaths) + " 隻消費者連續 4 單位未進食而死亡。");
    if (oldP && !s.producerCount) ecoEvent(s, "生產者已全部消失。");
    if (oldC && !s.consumerCount) ecoEvent(s, "消費者已全部消失。");
    ecoCheckEnd(s);
}
int addOrganisms(EcoState& s, int type, int count, int row = -1, int col = -1) {
    vector<int> free; for (int i = 0; i < CELLS; ++i) if (!s.grid[i]) free.push_back(i);
    for (int i = (int)free.size() - 1; i > 0; --i) swap(free[i], free[(size_t)(ecoUnit(s) * (i + 1))]);
    if (row >= 0 && col >= 0) stable_sort(free.begin(), free.end(), [&](int a, int b) {
        auto d = [&](int x) { return max(abs(x / COLS - row), abs(x % COLS - col)); };
        return d(a) < d(b);
    });
    int added = min(count, (int)free.size());
    for (int i = 0; i < added; ++i) ecoInsert(s, free[i], type);
    ecoCounts(s);
    if (added) ecoEvent(s, "手動加入 " + to_string(added) + (type == 1 ? " 隻生產者。" : " 隻消費者。"));
    ecoCheckEnd(s); return added;
}
void showEco(const EcoState& s) {
    cout << "\n=== A｜生態模擬　t=" << s.tick << " ===\n"
         << "生產者 " << s.producerCount << "　消費者 " << s.consumerCount
         << "　棲地使用率 " << fixed << setprecision(1) << 100.0 * (s.producerCount + s.consumerCount) / CELLS << "%"
         << "　繁殖 " << s.births << "　捕食 " << s.eaten << "　飢餓死亡 " << s.deaths << "\n";
    cout << "圖例：. 空格  + 生產者  C 消費者\n";
    for (int r = 0; r < ROWS; ++r) {
        for (int c = 0; c < COLS; ++c) { int x = s.grid[r * COLS + c]; cout << (x == 1 ? '+' : x == 2 ? 'C' : '.'); }
        cout << '\n';
    }
    cout << "最近紀錄：\n"; for (const auto& e : s.events) cout << "  " << e << '\n';
    if (s.ended) cout << "模擬已終止。請重新建立情境後繼續。\n";
}

uint32_t liftRandom(BuildingState& s) {
    uint32_t n = s.rng; n ^= n << 13; n ^= n >> 17; n ^= n << 5; s.rng = n; return n;
}
int randomInt(BuildingState& s, int lo, int hi) {
    return lo + (int)((liftRandom(s) / 4294967296.0) * (hi - lo + 1));
}
int signOf(int x) { return (x > 0) - (x < 0); }
string floorName(int f) { return f <= 9 ? to_string(f) : string(1, char('A' + f - 10)); }
void bEvent(BuildingState& s, const string& message) {
    s.events.insert(s.events.begin(), "t=" + to_string(s.tick) + "  " + message);
    if (s.events.size() > 8) s.events.pop_back();
}
int personIndex(const BuildingState& s, int id) {
    for (int i = 0; i < s.peopleCount; ++i) if (s.people[i].id == id) return i;
    return -1;
}
int nextDestination(BuildingState& s, int floor, bool fromEntrance = false) {
    if (fromEntrance) return randomInt(s, 2, 12);
    if (liftRandom(s) / 4294967296.0 < 0.8) return 1;
    vector<int> options; for (int f = 2; f <= 11; ++f) if (f != floor) options.push_back(f);
    return options[randomInt(s, 0, (int)options.size() - 1)];
}
bool insertPassenger(BuildingState& s, int floor, int destination = -1) {
    if (s.peopleCount >= PEOPLE_LIMIT || floor < 1 || floor > FLOORS) return false;
    if (destination < 0) destination = nextDestination(s, floor, floor == 1);
    if (destination < 1 || destination > FLOORS || destination == floor) return false;
    Person p; p.id = s.nextPersonId++; p.floor = floor; p.destination = destination;
    p.waitStarted = s.tick; p.status = 0; s.people[s.peopleCount++] = p;
    return true;
}
int requestDirection(const Person& p) { return signOf(p.destination - p.floor); }
int directionForRiders(const BuildingState& s, const Lift& e) {
    for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0 && s.people[i].destination != e.floor) return signOf(s.people[i].destination - e.floor); }
    return e.direction;
}
double liftPosition(const Lift& e) { return e.phase == 1 ? e.from + (e.to - e.from) * 0.5 : e.floor; }
array<int, FLOORS + 1>& directionalAssignments(BuildingState& s, int dir) { return dir > 0 ? s.upAssignment : s.downAssignment; }
bool canServeCall(const BuildingState& s, const Lift& e, int floor, int dir) {
    if (e.passengers.empty()) return e.pickupFloor < 0 || (e.pickupFloor == floor && e.pickupDirection == dir);
    if (directionForRiders(s, e) != dir || (floor - liftPosition(e)) * dir < 0) return false;
    if ((int)e.passengers.size() < LIFT_CAPACITY) return true;
    for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0 && s.people[i].destination == floor) return true; }
    return false;
}
struct Call { int floor, direction, waitStarted, personId; };
vector<Call> collectCalls(const BuildingState& s) {
    vector<Call> calls;
    for (int i = 0; i < s.peopleCount; ++i) {
        const Person& p = s.people[i]; if (p.status != 0) continue;
        int dir = requestDirection(p); auto it = find_if(calls.begin(), calls.end(), [&](const Call& c) { return c.floor == p.floor && c.direction == dir; });
        if (it == calls.end()) calls.push_back({p.floor, dir, p.waitStarted, p.id});
        else if (p.waitStarted < it->waitStarted || (p.waitStarted == it->waitStarted && p.id < it->personId)) { it->waitStarted = p.waitStarted; it->personId = p.id; }
    }
    sort(calls.begin(), calls.end(), [](const Call& a, const Call& b) { return a.waitStarted != b.waitStarted ? a.waitStarted < b.waitStarted : a.personId < b.personId; });
    return calls;
}
void assignCalls(BuildingState& s) {
    s.upAssignment.fill(-1); s.downAssignment.fill(-1); auto calls = collectCalls(s);
    for (auto& e : s.lifts) {
        auto it = find_if(calls.begin(), calls.end(), [&](const Call& c) { return c.floor == e.pickupFloor && c.direction == e.pickupDirection; });
        if (!e.passengers.empty() || it == calls.end() || directionalAssignments(s, it->direction)[it->floor] != -1) { e.pickupFloor = -1; e.pickupDirection = 0; }
        else directionalAssignments(s, it->direction)[it->floor] = e.id;
    }
    for (const Call& call : calls) {
        auto& assigned = directionalAssignments(s, call.direction); if (assigned[call.floor] != -1) continue;
        int chosen = -1; double best = numeric_limits<double>::infinity();
        for (const auto& e : s.lifts) {
            if (!canServeCall(s, e, call.floor, call.direction)) continue;
            double score = call.floor == 1 ? e.usage : abs(liftPosition(e) - call.floor);
            if (score < best || (score == best && (chosen < 0 || e.id < chosen))) { best = score; chosen = e.id; }
        }
        assigned[call.floor] = chosen;
        if (chosen >= 0) { Lift& e = s.lifts[chosen]; if (e.passengers.empty()) { e.pickupFloor = call.floor; e.pickupDirection = call.direction; } }
    }
}
int selectTarget(BuildingState& s, Lift& e) {
    if (e.passengers.empty()) return e.pickupFloor >= 0 && directionalAssignments(s, e.pickupDirection)[e.pickupFloor] == e.id ? e.pickupFloor : -1;
    int dir = directionForRiders(s, e); vector<int> stops;
    for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0) { int d = s.people[i].destination; if ((d - e.floor) * dir >= 0 && find(stops.begin(), stops.end(), d) == stops.end()) stops.push_back(d); } }
    for (int f = 1; f <= FLOORS; ++f) if (directionalAssignments(s, dir)[f] == e.id && canServeCall(s, e, f, dir) && find(stops.begin(), stops.end(), f) == stops.end()) stops.push_back(f);
    if (stops.empty()) return -1;
    sort(stops.begin(), stops.end(), [&](int a, int b) { return abs(a - e.floor) != abs(b - e.floor) ? abs(a - e.floor) < abs(b - e.floor) : a < b; });
    return stops.front();
}
bool serviceFloor(BuildingState& s, Lift& e) {
    vector<int> exiting;
    for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0 && s.people[i].destination == e.floor) exiting.push_back(id); }
    int exited = 0;
    for (int id : exiting) {
        int i = personIndex(s, id); if (i < 0) continue;
        Person p = s.people[i]; ++s.people[i].journeys;
        if (e.floor == 1) { s.completedWait += p.totalWait; ++s.completed; s.people[i] = s.people[--s.peopleCount]; }
        else { s.people[i].status = 2; s.people[i].lift = -1; s.people[i].stayRemaining = randomInt(s, 20, 100); }
        e.passengers.erase(remove(e.passengers.begin(), e.passengers.end(), id), e.passengers.end()); ++exited;
    }
    if (!e.passengers.empty()) e.direction = directionForRiders(s, e);
    assignCalls(s);
    if (e.passengers.empty() && e.pickupFloor == e.floor) e.direction = e.pickupDirection;
    int dir = e.direction; vector<int> waiting;
    if (dir && directionalAssignments(s, dir)[e.floor] == e.id && canServeCall(s, e, e.floor, dir)) {
        for (int i = 0; i < s.peopleCount; ++i) if (s.people[i].status == 0 && s.people[i].floor == e.floor && requestDirection(s.people[i]) == dir) waiting.push_back(s.people[i].id);
        sort(waiting.begin(), waiting.end(), [&](int a, int b) { int ia = personIndex(s, a), ib = personIndex(s, b); return s.people[ia].waitStarted != s.people[ib].waitStarted ? s.people[ia].waitStarted < s.people[ib].waitStarted : a < b; });
    }
    int boarded = 0;
    for (int id : waiting) {
        if ((int)e.passengers.size() >= LIFT_CAPACITY) break;
        int i = personIndex(s, id); if (i < 0) continue;
        int waited = max(0, s.tick - s.people[i].waitStarted); s.people[i].totalWait += waited; s.totalWait += waited; ++s.boardings;
        s.people[i].status = 1; s.people[i].lift = e.id; e.passengers.push_back(id); ++boarded;
    }
    if (!boarded && !exited) return false;
    if (boarded) { e.pickupFloor = -1; e.pickupDirection = 0; }
    int duration = max(2, (int)ceil((boarded + exited) * 0.7));
    e.phase = 2; e.doorRemaining = duration; e.from = e.to = e.floor;
    e.lastStop = {e.floor, boarded, exited, duration};
    bEvent(s, to_string(e.id + 1) + " 號電梯 " + floorName(e.floor) + "F：上車 " + to_string(boarded) + "、下車 " + to_string(exited) + "，停留 " + to_string(duration) + " 單位");
    assignCalls(s); e.target = selectTarget(s, e); return true;
}
void startNextFloor(BuildingState& s, Lift& e) {
    int target = selectTarget(s, e); e.target = target;
    if (target < 0 || target == e.floor) { e.phase = 0; if (e.passengers.empty()) e.direction = 0; e.from = e.to = e.floor; return; }
    e.direction = signOf(target - e.floor); e.from = e.floor; e.to = e.floor + e.direction; e.phase = 1;
}
void refreshBuilding(BuildingState&) {}
void stepBuilding(BuildingState& s) {
    ++s.tick;
    for (int i = 0; i < s.peopleCount; ++i) if (s.people[i].status == 2 && --s.people[i].stayRemaining <= 0) {
        s.people[i].destination = nextDestination(s, s.people[i].floor); s.people[i].status = 0; s.people[i].waitStarted = s.tick; s.people[i].stayRemaining = 0;
    }
    if (s.autoArrivals) { int requested = randomInt(s, 0, 2), added = 0; for (int n = 0; n < requested; ++n) if (insertPassenger(s, 1)) ++added; if (added) bEvent(s, "1F 新增 " + to_string(added) + " 位乘客。"); }
    assignCalls(s);
    for (auto& e : s.lifts) {
        if (e.phase == 2) { if (--e.doorRemaining > 0) continue; e.doorRemaining = 0; e.phase = 0; continue; }
        if (e.phase == 1) {
            e.floor = e.to; ++e.distance; e.usage += (int)e.passengers.size() + 3;
            for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0) s.people[i].floor = e.floor; }
            e.phase = 0; serviceFloor(s, e); continue;
        }
        if (!serviceFloor(s, e)) startNextFloor(s, e);
    }
}
bool addPassenger(BuildingState& s, int floor, int destination = -1) {
    if (!insertPassenger(s, floor, destination)) return false;
    const Person& p = s.people[s.peopleCount - 1]; bEvent(s, floorName(p.floor) + "F 新增乘客，前往 " + floorName(p.destination) + "F"); assignCalls(s); return true;
}
bool removePassenger(BuildingState& s) {
    if (!s.peopleCount) return false;
    int index = randomInt(s, 0, s.peopleCount - 1), id = s.people[index].id;
    s.people[index] = s.people[--s.peopleCount];
    for (auto& e : s.lifts) e.passengers.erase(remove(e.passengers.begin(), e.passengers.end(), id), e.passengers.end());
    bEvent(s, "移除乘客 #" + to_string(id) + "。"); assignCalls(s); return true;
}
void recallElevators(BuildingState& s) {
    for (auto& e : s.lifts) {
        e.floor = e.from = e.to = 1; e.direction = e.passengers.empty() ? 0 : (directionForRiders(s, e) ? directionForRiders(s, e) : -1);
        e.phase = e.doorRemaining = 0; e.target = -1; e.pickupFloor = -1; e.pickupDirection = 0;
        for (int id : e.passengers) { int i = personIndex(s, id); if (i >= 0) s.people[i].floor = 1; }
    }
    bEvent(s, "三台電梯立即回到 1F，車內乘客保留。"); assignCalls(s);
}
void resetBuilding(BuildingState& s, bool showcase) {
    s = BuildingState{}; s.rng = 1208;
    for (int i = 0; i < LIFTS; ++i) { s.lifts[i].id = i; s.lifts[i].floor = 1; }
    s.upAssignment.fill(-1); s.downAssignment.fill(-1); bEvent(s, "三台電梯就緒，每層移動需 2 個時間單位。");
    if (showcase) { for (int i = 0; i < 50; ++i) stepBuilding(s); bEvent(s, "課堂情境：依正常規則預跑 50 個時間單位。"); }
}
void showBuilding(const BuildingState& s) {
    array<int, FLOORS + 1> staying{}, waiting{}; int riding = 0;
    for (int i = 0; i < s.peopleCount; ++i) { if (s.people[i].status == 0) ++waiting[s.people[i].floor]; else if (s.people[i].status == 2) ++staying[s.people[i].floor]; else ++riding; }
    cout << "\n=== B｜電梯調度　t=" << s.tick << " ===\n";
    cout << "人數 " << s.peopleCount << "/150　停留 " << accumulate(staying.begin(), staying.end(), 0)
         << "　搭乘 " << riding << "　候梯 " << accumulate(waiting.begin(), waiting.end(), 0)
         << "　平均等候 " << fixed << setprecision(1) << (s.boardings ? (double)s.totalWait / s.boardings : 0) << " 單位\n";
    cout << "樓層   停留區                電梯                         候梯區\n";
    for (int f = FLOORS; f >= 1; --f) {
        cout << setw(3) << (floorName(f) + "F") << "    " << setw(3) << staying[f] << " 人";
        for (const auto& e : s.lifts) {
            if (e.floor == f || (e.phase == 1 && (e.from == f || e.to == f)))
                cout << "  [" << e.id + 1 << ":" << e.passengers.size() << "/10" << (e.direction > 0 ? "↑" : e.direction < 0 ? "↓" : "·") << "]";
            else cout << "          ";
        }
        cout << "    " << waiting[f] << " 人\n";
    }
    cout << "電梯狀態：\n";
    for (const auto& e : s.lifts) cout << "  " << e.id + 1 << "號 " << floorName(e.floor) << "F　" << e.passengers.size() << "/10 人　累計使用 " << e.usage << "　移動 " << e.distance << " 層\n";
    cout << "累計：完成離場 " << s.completed << " 人　完成上車 " << s.boardings << " 次　總等候 " << s.totalWait
         << " 單位　離場者平均等候 " << (s.completed ? to_string((double)s.completedWait / s.completed) : string("—")) << "\n";
    cout << "自動人流：" << (s.autoArrivals ? "開啟" : "關閉") << "\n最近紀錄：\n";
    for (const auto& e : s.events) cout << "  " << e << '\n';
}

int askInt(const string& prompt, int lo, int hi) {
    while (true) {
        cout << prompt; string line; if (!getline(cin, line)) return lo;
        try { size_t used = 0; long value = stol(line, &used); if (used == line.size() && value >= lo && value <= hi) return (int)value; } catch (...) {}
        cout << "請輸入 " << lo << " 到 " << hi << " 之間的整數。\n";
    }
}
bool askYesNo(const string& prompt) {
    while (true) { cout << prompt << " (y/n)："; string a; if (!getline(cin, a)) return false; if (a == "y" || a == "Y") return true; if (a == "n" || a == "N") return false; cout << "請輸入 y 或 n。\n"; }
}
void advanceEcoMenu(EcoState& s, int steps) {
    for (int i = 0; i < steps && !s.ended; ++i) stepEco(s);
}
void advanceBuildingMenu(BuildingState& s, int steps) { for (int i = 0; i < steps; ++i) stepBuilding(s); }
void ecosystemMenu(EcoState& s) {
    while (true) {
        showEco(s);
        cout << "\n1 單步　2 前進多個時間單位　3 切換初始情境　4 手動加入生物　5 重設數量　0 返回主選單\n";
        int action = askInt("選擇：", 0, 5); if (action == 0) return;
        if (action == 1) stepEco(s);
        else if (action == 2) { int n = askInt("前進幾個時間單位（1–10000）：", 1, 10000); advanceEcoMenu(s, n); }
        else if (action == 3) {
            cout << "情境：1 標準生態 (400,140)　2 生產者多 (1200,40)　3 消費者多 (120,260)\n";
            int p = askInt("選擇：", 1, 3); int counts[3][2] = {{400,140},{1200,40},{120,260}}; resetEco(s, counts[p-1][0], counts[p-1][1]);
        } else if (action == 4) {
            cout << "加入類型：1 生產者　2 消費者\n"; int type = askInt("選擇：", 1, 2);
            int count = askInt("加入數量：", 1, CELLS); int added = addOrganisms(s, type, count);
            cout << "已加入 " << added << " 隻。\n";
        } else if (action == 5) {
            int p = askInt("初始生產者數量：", 0, CELLS), c = askInt("初始消費者數量：", 0, CELLS - p);
            resetEco(s, p, c);
        }
    }
}
void buildingMenu(BuildingState& s) {
    while (true) {
        showBuilding(s);
        cout << "\n1 單步　2 前進多個時間單位　3 手動加入乘客　4 開關一樓自動人流　5 移除一位乘客　6 三台電梯全部回 1F　7 重設大樓　0 返回主選單\n";
        int action = askInt("選擇：", 0, 7); if (action == 0) return;
        if (action == 1) stepBuilding(s);
        else if (action == 2) { int n = askInt("前進幾個時間單位（1–10000）：", 1, 10000); advanceBuildingMenu(s, n); }
        else if (action == 3) {
            int floor = askInt("出發樓層（1–12；10=A、11=B、12=C）：", 1, 12);
            int dest = askInt("目的樓層（0 隨機、1–12）：", 0, 12);
            if (dest == floor) cout << "出發樓層和目的樓層不能相同。\n";
            else if (!addPassenger(s, floor, dest == 0 ? -1 : dest)) cout << "大樓已達 150 人上限。\n";
        } else if (action == 4) { s.autoArrivals = !s.autoArrivals; cout << "一樓自動人流已" << (s.autoArrivals ? "開啟。\n" : "關閉。\n"); }
        else if (action == 5) cout << (removePassenger(s) ? "已移除一位乘客。\n" : "大樓目前沒有乘客。\n");
        else if (action == 6) recallElevators(s);
        else if (action == 7) { bool showcase = askYesNo("使用預跑 50 單位的課堂示範情境？"); resetBuilding(s, showcase); }
    }
}

int main() {
#ifdef _WIN32
    SetConsoleOutputCP(CP_UTF8); SetConsoleCP(CP_UTF8);
#endif
    ios::sync_with_stdio(false); cin.tie(nullptr);
    EcoState ecosystem; resetEco(ecosystem, 400, 140);
    BuildingState building; resetBuilding(building, true);
    cout << "CGU AI｜程式設計互動實驗室（C++17）\n";
    while (true) {
        cout << "\n選擇專題：1 生態模擬　2 電梯調度　0 結束\n";
        int choice = askInt("選擇：", 0, 2); if (choice == 0) break;
        if (choice == 1) ecosystemMenu(ecosystem); else buildingMenu(building);
    }
    cout << "程式結束。\n"; return 0;
}
