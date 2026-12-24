#!/usr/bin/env python3
"""Python 3 + Pillow with WebP support.
Run: python3 gpt_astra_solver.py 'maze_challenge(2).json' maze_challenge.webp
Outputs go to the working directory. Coordinates are zero-based [x,y].
"""
import argparse
from collections import deque
from hashlib import sha256
from heapq import heappop, heappush
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROUTE = Path('gpt_astra_route.json')
PNG = Path('gpt_astra_solution.png')
REPORT = Path('gpt_astra_validation.json')
GREEN = (0, 255, 107)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def bfs(grid, start, goal):
    queue = deque([start])
    parent = {start: None}
    explored = 0
    while queue:
        p = x, y = queue.popleft()
        explored += 1
        if p == goal:
            path = []
            while p is not None:
                path.append(p)
                p = parent[p]
            return path[::-1], explored, len(parent)
        for a, b in ((x+1,y), (x,y+1), (x-1,y), (x,y-1)):
            if (0 <= a < 51 and 0 <= b < 51 and grid[b][a] == '0'
                    and (a,b) not in parent):
                parent[a,b] = p
                queue.append((a,b))
    raise ValueError('Unreachable goal')


def reverse_dijkstra(grid, goal):
    # Independent graph representation using flattened cell IDs.
    free = {i for i, c in enumerate(''.join(grid)) if c == '0'}
    root = goal[1]*51 + goal[0]
    dist, ways, heap = {root: 0}, {root: 1}, [(0, root)]
    while heap:
        d, u = heappop(heap)
        if d != dist[u]:
            continue
        for v in (u-51, u+51, u-1, u+1):
            if v not in free or abs(v%51-u%51) > 1:
                continue
            if d+1 < dist.get(v, float('inf')):
                dist[v], ways[v] = d+1, ways[u]
                heappush(heap, (d+1, v))
            elif d+1 == dist[v]:
                ways[v] += ways[u]
    return dist, ways


def center(p):
    # Original WebP grid starts at pixel (48,105), cell width 24.
    return 60 + 24*p[0], 117 + 24*p[1]


def render(source, path):
    image = Image.open(source).convert('RGB')
    pen = ImageDraw.Draw(image)
    points = list(map(center, path))
    pen.line(points, fill=GREEN, width=9)
    for x,y in points:
        pen.rectangle((x-4,y-4,x+4,y+4), fill=GREEN)
    image.save(PNG)


def check_image(source, grid, path):
    base = Image.open(source).convert('RGB')
    actual = Image.open(PNG).convert('RGB')
    if base.size != actual.size or base.size != (1320,1465):
        return False
    cells = {(x,y) for y in range(51) for x in range(51)}
    walls = {p for p in cells if grid[p[1]][p[0]] == '1'}
    if walls != {p for p in cells if min(base.getpixel(center(p))) > 150}:
        return False
    if {p for p in cells if actual.getpixel(center(p)) == GREEN} != set(path):
        return False
    # Independently build the exact expected pixel footprint from each edge.
    expected = base.copy()
    for a,b in zip(path, path[1:]):
        x,y = center(a)
        u,v = center(b)
        expected.paste(GREEN, (min(x,u)-4,min(y,v)-4,max(x,u)+5,max(y,v)+5))
    return expected.tobytes() == actual.tobytes()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('maze', type=Path)
    parser.add_argument('image', type=Path)
    args = parser.parse_args()
    inputs = [args.maze, args.image]
    before = [digest(f) for f in inputs]
    data = json.loads(args.maze.read_text())
    grid = data['grid']
    start, goal = tuple(data['start']), tuple(data['goal'])
    if not (data['coordinate_order'] == 'x,y' and start == (1,1)
            and goal == (49,49) and data['wall'] == 1 and data['walkable'] == 0
            and data['height'] == data['width'] == len(grid) == 51
            and all(len(row)==51 and set(row) <= set('01') for row in grid)):
        raise ValueError('Unexpected maze specification')
    path, explored, discovered = bfs(grid, start, goal)
    ROUTE.write_text('[\n  ' + ',\n  '.join(map(json.dumps,path)) + '\n]\n')
    render(args.image, path)

    route = [tuple(p) for p in json.loads(ROUTE.read_text())]
    grid = json.loads(args.maze.read_text())['grid']
    dist, ways = reverse_dijkstra(grid, goal)
    steps = len(route)-1
    moves = [(u-x,v-y) for (x,y),(u,v) in zip(route, route[1:])]
    invalid = sum(abs(dx)+abs(dy)!=1 for dx,dy in moves)
    outside = sum(not (0<=x<51 and 0<=y<51) for x,y in route)
    walls = sum(grid[y][x]=='1' for x,y in route if 0<=x<51 and 0<=y<51)
    first = start[1]*51+start[0]
    checks = dict(start_correct=route[0]==start, goal_correct=route[-1]==goal,
                  export_matches_bfs=route==path,
                  valid_cells_and_moves=walls==outside==invalid==0,
                  step_count_correct=steps==sum(abs(a)+abs(b) for a,b in moves),
                  shortest=steps==dist[first],
                  distance_decreases_every_step=all(
                      dist.get(y*51+x)==steps-i for i,(x,y) in enumerate(route)),
                  image_matches_route_and_original=check_image(args.image,grid,route),
                  originals_unchanged=before==[digest(f) for f in inputs])
    result = dict(status='PASSED' if all(checks.values()) else 'FAILED',
                  algorithm='Breadth-first search', verification='Reverse Dijkstra',
                  coordinate_order='x,y', start=route[0], goal=route[-1],
                  total_steps=steps, total_coordinates=len(route),
                  explored_cells=explored, explored_definition='Dequeued including goal',
                  discovered_cells=discovered,
                  turning_points=sum(a!=b for a,b in zip(moves,moves[1:])),
                  optimal_routes=ways[first], shortest_distance=dist[first],
                  wall_crossings=walls, invalid_movements=invalid,
                  out_of_bounds_violations=outside, checks=checks,
                  sha256={f.name:digest(f) for f in inputs+[ROUTE,PNG,Path(__file__)]})
    REPORT.write_text(json.dumps(result, indent=2)+'\n')
    print(REPORT.read_text())
    if not all(checks.values()):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
