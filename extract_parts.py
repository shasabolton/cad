"""Extract laser-cut plates from an Onshape assembly STEP file.

Reads lex.step, ignores servos, horns, screws, and the PCB, and writes
parts.json: one record per plate with its plane and 2D loops in millimetres.
"""

import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_STEP = HERE / "lex.step"
DEFAULT_OUT = HERE / "parts.json"
DEFAULT_PREVIEW = HERE / "parts-preview.svg"

# Solids modelled as flat parts. "Part 1" is the servo horn that lives inside
# the 9g arm assembly, so it stays out with the other hardware.
LASER_NAMES = {
    "qr code",
    "eybrow gear",
    "chin1",
    "top",
    "head2",
    "euebrow pin",
    "nose",
    "eyebrow right",
    "eyebrow slider",
    "eyebrow left",
    "nose tip",
    "top lip",
    "head1",
    "eye left",
    "eyebrow gear left",
    "hanger",
    "bottom lip",
    "chin2",
    "eyebrow axle",
    "bottom",
    "right wall",
    "servo mount",
    "left wall",
    "eye slider",
    "right eye",
    "eyebrow axle left",
    "eyebrow pin left",
}

FACE_NAMES = {
    "head1",
    "head2",
    "chin1",
    "chin2",
    "nose",
    "nose tip",
    "top lip",
    "bottom lip",
    "eye left",
    "right eye",
    "eyebrow left",
    "eyebrow right",
}

WALL_NAMES = {"top", "bottom", "left wall", "right wall"}

# Named hardware solids worth measuring so a mis-classification is obvious.
# Everything else in the file is a PCB footprint and is not walked.
CHECK_HARDWARE = {
    "m2 x 4mm Machine screw",
    "2 X 8mm screw",
    "9g Servo",
    "Part 1",
}

NOMINAL_MM = 3.2
# Accept a plate whose parallel faces are this close to the stock thickness.
THICKNESS_TOL_M = 0.0004  # 0.4 mm
SAGITTA_M = 0.00002  # 0.02 mm, chord error for arcs
CHAIN_TOL_M = 0.00005  # 0.05 mm, gap allowed between consecutive edges
PLANE_TOL_M = 0.00005

KEEP_TYPES = {
    "MANIFOLD_SOLID_BREP",
    "CLOSED_SHELL",
    "ADVANCED_FACE",
    "FACE_BOUND",
    "EDGE_LOOP",
    "ORIENTED_EDGE",
    "EDGE_CURVE",
    "VERTEX_POINT",
    "CARTESIAN_POINT",
    "DIRECTION",
    "VECTOR",
    "LINE",
    "CIRCLE",
    "ELLIPSE",
    "B_SPLINE_CURVE_WITH_KNOTS",
    "B_SPLINE_CURVE",
    "TRIMMED_CURVE",
    "POLYLINE",
    "PLANE",
    "AXIS2_PLACEMENT_3D",
}


def split_args(text):
    args = []
    buf = []
    depth = 0
    in_str = False
    i = 0
    n = len(text)
    while i < n:
        c = text[i]
        if in_str:
            buf.append(c)
            if c == "'":
                if i + 1 < n and text[i + 1] == "'":
                    buf.append(text[i + 1])
                    i += 2
                    continue
                in_str = False
            i += 1
            continue
        if c == "'":
            in_str = True
            buf.append(c)
        elif c == "(":
            depth += 1
            buf.append(c)
        elif c == ")":
            depth -= 1
            buf.append(c)
        elif c == "," and depth == 0:
            args.append("".join(buf).strip())
            buf = []
        else:
            buf.append(c)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        args.append(tail)
    return args


def unquote(token):
    token = token.strip()
    if len(token) >= 2 and token[0] == "'" and token[-1] == "'":
        return token[1:-1].replace("''", "'")
    return token


def ref_of(token):
    token = token.strip()
    if token.startswith("#"):
        return int(token[1:].split(",")[0])
    return None


def refs_of(token):
    return [int(n) for n in re.findall(r"#(\d+)", token)]


def nums_of(token):
    token = token.strip()
    if token.startswith("(") and token.endswith(")"):
        token = token[1:-1]
    if not token.strip():
        return []
    return [float(x) for x in token.split(",") if x.strip()]


def flag(token):
    token = token.strip()
    if token == ".T.":
        return True
    if token == ".F.":
        return False
    raise ValueError(f"expected boolean, got {token}")


def parse_step(path):
    data = path.read_text(encoding="utf-8", errors="replace")
    marker = data.find("DATA;")
    if marker < 0:
        raise SystemExit("STEP DATA section not found")
    data = data[marker + 5 :]
    end = data.rfind("ENDSEC;")
    if end > 0:
        data = data[:end]

    entities = {}
    i = 0
    n = len(data)
    count = 0
    while True:
        h = data.find("#", i)
        if h < 0:
            break
        eq = data.find("=", h, h + 40)
        if eq < 0:
            i = h + 1
            continue
        id_text = data[h + 1 : eq].strip()
        if not id_text.isdigit():
            i = h + 1
            continue
        eid = int(id_text)
        p = eq + 1
        while p < n and data[p] in " \r\n\t":
            p += 1
        if p >= n:
            break
        if data[p] == "(":
            j = _skip_group(data, p)
            semi = data.find(";", j)
            i = semi + 1 if semi >= 0 else j
            continue

        t_end = p
        while t_end < n and (data[t_end].isalnum() or data[t_end] == "_"):
            t_end += 1
        typ = data[p:t_end]
        if t_end >= n or data[t_end] != "(":
            semi = data.find(";", t_end)
            i = semi + 1 if semi >= 0 else t_end + 1
            continue
        j = _skip_group(data, t_end)
        body = data[t_end + 1 : j - 1] if typ in KEEP_TYPES else None
        entities[eid] = (typ, body)
        count += 1
        if count % 200000 == 0:
            print(f"  parsed {count} entities", flush=True)
        semi = data.find(";", j)
        i = semi + 1 if semi >= 0 else j
    print(f"  indexed {len(entities)} entities", flush=True)
    return entities


def _skip_group(data, start):
    """Advance past the parenthesised group that begins at start."""
    depth = 0
    in_str = False
    j = start
    n = len(data)
    while j < n:
        c = data[j]
        if in_str:
            if c == "'":
                if j + 1 < n and data[j + 1] == "'":
                    j += 2
                    continue
                in_str = False
        else:
            if c == "'":
                in_str = True
            elif c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    return j + 1
        j += 1
    return j


class Model:
    def __init__(self, entities):
        self.e = entities
        self._point = {}
        self._dir = {}
        self._axis = {}
        self._curve = {}

    def args(self, eid):
        typ, body = self.e[eid]
        return typ, split_args(body)

    def point(self, eid):
        hit = self._point.get(eid)
        if hit is not None:
            return hit
        typ, args = self.args(eid)
        if typ == "VERTEX_POINT":
            value = self.point(ref_of(args[1]))
        elif typ == "CARTESIAN_POINT":
            nums = nums_of(args[1])
            while len(nums) < 3:
                nums.append(0.0)
            value = (nums[0], nums[1], nums[2])
        else:
            raise TypeError(f"#{eid} is {typ}, not a point")
        self._point[eid] = value
        return value

    def direction(self, eid):
        hit = self._dir.get(eid)
        if hit is not None:
            return hit
        typ, args = self.args(eid)
        if typ != "DIRECTION":
            raise TypeError(f"#{eid} is {typ}, not a direction")
        nums = nums_of(args[1])
        while len(nums) < 3:
            nums.append(0.0)
        value = normalize((nums[0], nums[1], nums[2]))
        self._dir[eid] = value
        return value

    def axis2(self, eid):
        hit = self._axis.get(eid)
        if hit is not None:
            return hit
        typ, args = self.args(eid)
        if typ != "AXIS2_PLACEMENT_3D":
            raise TypeError(f"#{eid} is {typ}, not an axis placement")
        origin = self.point(ref_of(args[1]))
        normal = (0.0, 0.0, 1.0)
        xdir = (1.0, 0.0, 0.0)
        if len(args) > 2 and ref_of(args[2]) is not None:
            normal = self.direction(ref_of(args[2]))
        if len(args) > 3 and ref_of(args[3]) is not None:
            xdir = self.direction(ref_of(args[3]))
        xdir = orthogonalize(xdir, normal)
        ydir = cross(normal, xdir)
        value = (origin, normal, xdir, ydir)
        self._axis[eid] = value
        return value

    def curve(self, eid):
        hit = self._curve.get(eid)
        if hit is not None:
            return hit
        typ, args = self.args(eid)
        if typ == "LINE":
            origin = self.point(ref_of(args[1]))
            _, vargs = self.args(ref_of(args[2]))
            direc = self.direction(ref_of(vargs[1]))
            mag = float(vargs[2])
            value = ("line", origin, scale(direc, mag))
        elif typ == "CIRCLE":
            place = self.axis2(ref_of(args[1]))
            value = ("circle", place, float(args[2]))
        elif typ == "ELLIPSE":
            place = self.axis2(ref_of(args[1]))
            value = ("ellipse", place, float(args[2]), float(args[3]))
        elif typ == "POLYLINE":
            pts = [self.point(r) for r in refs_of(args[1])]
            value = ("polyline", pts)
        elif typ in ("B_SPLINE_CURVE_WITH_KNOTS", "B_SPLINE_CURVE"):
            value = self._spline(typ, args)
        elif typ == "TRIMMED_CURVE":
            basis = self.curve(ref_of(args[1]))
            value = ("trimmed", basis, args)
        else:
            raise TypeError(f"unsupported curve #{eid} {typ}")
        self._curve[eid] = value
        return value

    def _spline(self, typ, args):
        degree = int(args[1])
        controls = [self.point(r) for r in refs_of(args[2])]
        if typ == "B_SPLINE_CURVE_WITH_KNOTS":
            closed = flag(args[4])
            mults = [int(float(x)) for x in nums_of(args[6])]
            knots_u = nums_of(args[7])
            knots = []
            for mult, knot in zip(mults, knots_u):
                knots.extend([knot] * mult)
        else:
            closed = flag(args[4])
            knots = None
        return ("spline", degree, controls, knots, closed)


def normalize(v):
    length = math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])
    if length < 1e-15:
        return (0.0, 0.0, 0.0)
    return (v[0] / length, v[1] / length, v[2] / length)


def scale(v, k):
    return (v[0] * k, v[1] * k, v[2] * k)


def add(a, b):
    return (a[0] + b[0], a[1] + b[1], a[2] + b[2])


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def dist(a, b):
    d = sub(a, b)
    return math.sqrt(dot(d, d))


def orthogonalize(xdir, normal):
    # Remove any component along the normal so the pair is a right-handed basis.
    d = dot(xdir, normal)
    raw = (xdir[0] - normal[0] * d, xdir[1] - normal[1] * d, xdir[2] - normal[2] * d)
    raw = normalize(raw)
    if dot(raw, raw) < 0.5:
        helper = (1.0, 0.0, 0.0) if abs(normal[0]) < 0.9 else (0.0, 1.0, 0.0)
        raw = normalize(cross(normal, helper))
    return raw


def find_span(n, degree, u, knots):
    if u >= knots[n + 1] - 1e-15:
        return n
    if u <= knots[degree]:
        return degree
    low = degree
    high = n + 1
    mid = (low + high) // 2
    while u < knots[mid] or u >= knots[mid + 1]:
        if u < knots[mid]:
            high = mid
        else:
            low = mid
        mid = (low + high) // 2
    return mid


def basis_funs(span, u, degree, knots):
    basis = [0.0] * (degree + 1)
    left = [0.0] * (degree + 1)
    right = [0.0] * (degree + 1)
    basis[0] = 1.0
    for j in range(1, degree + 1):
        left[j] = u - knots[span + 1 - j]
        right[j] = knots[span + j] - u
        saved = 0.0
        for r in range(j):
            den = right[r + 1] + left[j - r]
            temp = basis[r] / den if den != 0.0 else 0.0
            basis[r] = saved + right[r + 1] * temp
            saved = left[j - r] * temp
        basis[j] = saved
    return basis


def eval_spline(controls, degree, knots, u):
    n = len(controls) - 1
    if knots is None:
        raise ValueError("B_SPLINE_CURVE without knots is not supported")
    span = find_span(n, degree, u, knots)
    basis = basis_funs(span, u, degree, knots)
    x = y = z = 0.0
    for j in range(degree + 1):
        px, py, pz = controls[span - degree + j]
        b = basis[j]
        x += px * b
        y += py * b
        z += pz * b
    return (x, y, z)


def circle_point(place, radius, u, minor=None):
    origin, _normal, xdir, ydir = place
    cu = math.cos(u)
    su = math.sin(u)
    rx = radius
    ry = radius if minor is None else minor
    return (
        origin[0] + rx * cu * xdir[0] + ry * su * ydir[0],
        origin[1] + rx * cu * xdir[1] + ry * su * ydir[1],
        origin[2] + rx * cu * xdir[2] + ry * su * ydir[2],
    )


def param_on_circle(place, radius, point, minor=None):
    origin, _normal, xdir, ydir = place
    rel = sub(point, origin)
    rx = radius
    ry = radius if minor is None else minor
    local_x = dot(rel, xdir) / rx if rx else 0.0
    local_y = dot(rel, ydir) / ry if ry else 0.0
    return math.atan2(local_y, local_x)


def arc_steps(radius, delta, sagitta):
    if radius <= sagitta:
        return max(1, math.ceil(abs(delta) / (math.pi / 8)))
    # Chord sagitta s = r (1 - cos(theta/2)) => theta = 2 acos(1 - s/r)
    cos_half = max(-1.0, min(1.0, 1.0 - sagitta / radius))
    theta = 2.0 * math.acos(cos_half)
    if theta < 1e-6:
        theta = 0.2
    return max(1, math.ceil(abs(delta) / theta))


def sample_curve(curve, start, end, increasing, v1_id, v2_id):
    kind = curve[0]
    full = v1_id == v2_id
    if kind == "line":
        return [start, end], {"type": "line"}
    if kind == "polyline":
        pts = curve[1]
        if dist(pts[0], start) > dist(pts[-1], start):
            pts = list(reversed(pts))
        return pts, {"type": "spline"}
    if kind in ("circle", "ellipse"):
        place = curve[1]
        major = curve[2]
        minor = curve[3] if kind == "ellipse" else None
        u1 = param_on_circle(place, major, start, minor)
        u2 = param_on_circle(place, major, end, minor)
        if full:
            u2 = u1 + (2.0 * math.pi if increasing else -2.0 * math.pi)
        elif increasing:
            while u2 <= u1 + 1e-12:
                u2 += 2.0 * math.pi
        else:
            while u2 >= u1 - 1e-12:
                u2 -= 2.0 * math.pi
        steps = arc_steps(max(major, minor or major), u2 - u1, SAGITTA_M)
        pts = []
        for i in range(steps + 1):
            u = u1 + (u2 - u1) * i / steps
            pts.append(circle_point(place, major, u, minor))
        pts[0] = start
        pts[-1] = end
        origin = place[0]
        meta = {
            "type": "arc" if kind == "circle" else "ellipse",
            "center": origin,
            "radius": major,
            "clockwise": (u2 < u1),
        }
        if minor is not None:
            meta["minor"] = minor
        return pts, meta
    if kind == "spline":
        _tag, degree, controls, knots, closed = curve
        return sample_spline(controls, degree, knots, closed, start, end, increasing), {
            "type": "spline"
        }
    if kind == "trimmed":
        return sample_curve(curve[1], start, end, increasing, v1_id, v2_id)
    raise TypeError(f"cannot sample {kind}")


def sample_spline(controls, degree, knots, closed, start, end, increasing):
    u0 = knots[degree]
    u1 = knots[len(controls)]
    count = max(32, len(controls) * 8)
    params = [u0 + (u1 - u0) * i / count for i in range(count + 1)]
    cloud = [eval_spline(controls, degree, knots, u) for u in params]
    i_start = min(range(len(cloud)), key=lambda i: dist(cloud[i], start))
    i_end = min(range(len(cloud)), key=lambda i: dist(cloud[i], end))
    if not closed:
        lo, hi = sorted((i_start, i_end))
        pts = cloud[lo : hi + 1]
        if dist(pts[0], start) > dist(pts[-1], start):
            pts.reverse()
    else:
        forward = []
        i = i_start
        forward.append(cloud[i])
        while i != i_end:
            i = (i + 1) % len(cloud)
            forward.append(cloud[i])
            if len(forward) > len(cloud) + 2:
                break
        backward = []
        i = i_start
        backward.append(cloud[i])
        while i != i_end:
            i = (i - 1) % len(cloud)
            backward.append(cloud[i])
            if len(backward) > len(cloud) + 2:
                break
        pts = forward if increasing else backward
    if not pts:
        pts = [start, end]
    pts[0] = start
    pts[-1] = end
    return pts


def rdp(points, epsilon):
    if len(points) < 3:
        return points
    ax, ay = points[0][0], points[0][1]
    bx, by = points[-1][0], points[-1][1]
    abx, aby = bx - ax, by - ay
    ab2 = abx * abx + aby * aby
    worst = 0.0
    index = 0
    for i in range(1, len(points) - 1):
        px, py = points[i][0] - ax, points[i][1] - ay
        if ab2 == 0.0:
            d2 = px * px + py * py
        else:
            t = (px * abx + py * aby) / ab2
            dx = px - abx * t
            dy = py - aby * t
            d2 = dx * dx + dy * dy
        if d2 > worst:
            worst = d2
            index = i
    if worst <= epsilon * epsilon:
        return [points[0], points[-1]]
    left = rdp(points[: index + 1], epsilon)
    right = rdp(points[index:], epsilon)
    return left[:-1] + right


def signed_area(points):
    area = 0.0
    n = len(points)
    for i in range(n):
        x1, y1 = points[i]
        x2, y2 = points[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return area * 0.5


def project(point, origin, xdir, ydir):
    rel = sub(point, origin)
    return (dot(rel, xdir), dot(rel, ydir))


def loop_from_face(model, bound_id, origin, xdir, ydir):
    _typ, args = model.args(bound_id)
    bound_forward = flag(args[2])
    _ltyp, largs = model.args(ref_of(args[1]))
    if _ltyp != "EDGE_LOOP":
        raise TypeError(_ltyp)
    gaps = 0.0
    segments = []
    cursor = None
    for edge_id in refs_of(largs[1]):
        _et, eargs = model.args(edge_id)
        if _et != "ORIENTED_EDGE":
            raise TypeError(_et)
        curve_edge = ref_of(eargs[3])
        edge_forward = flag(eargs[4])
        traverse_forward = edge_forward == bound_forward
        _ct, cargs = model.args(curve_edge)
        v1 = ref_of(cargs[1])
        v2 = ref_of(cargs[2])
        curve = model.curve(ref_of(cargs[3]))
        same = flag(cargs[4])
        start_id = v1 if traverse_forward else v2
        end_id = v2 if traverse_forward else v1
        start = model.point(start_id)
        end = model.point(end_id)
        increasing = traverse_forward == same
        samples, meta = sample_curve(curve, start, end, increasing, v1, v2)
        if cursor is not None:
            gaps = max(gaps, dist(cursor, samples[0]))
        cursor = samples[-1]
        flat = [project(p, origin, xdir, ydir) for p in samples]
        if meta["type"] == "spline" and len(flat) > 4:
            flat = rdp(flat, SAGITTA_M)
        segments.append((flat, meta, samples[0]))
    return segments, gaps


def face_frame(model, face_id):
    _typ, args = model.args(face_id)
    surface_id = ref_of(args[2])
    stored = model.e.get(surface_id)
    if stored is None or stored[0] != "PLANE" or stored[1] is None:
        return None
    _styp, sargs = model.args(surface_id)
    agrees = flag(args[3])
    origin, normal, xdir, ydir = model.axis2(ref_of(sargs[1]))
    if not agrees:
        normal = scale(normal, -1.0)
        ydir = scale(ydir, -1.0)
    return {
        "bounds": refs_of(args[1]),
        "origin": origin,
        "normal": normal,
        "x": xdir,
        "y": ydir,
        "surface": "PLANE",
    }


def dedupe(points):
    if not points:
        return points
    out = [points[0]]
    for p in points[1:]:
        if dist2(out[-1], p) > 1e-12:
            out.append(p)
    if len(out) > 2 and dist2(out[0], out[-1]) < 1e-12:
        out.pop()
    return out


def dist2(a, b):
    dx = a[0] - b[0]
    dy = a[1] - b[1]
    return dx * dx + dy * dy


def mm(value):
    return round(value * 1000.0, 4)


def mm_pt(point):
    return [mm(point[0]), mm(point[1])]


def mm_vec(vector):
    return [round(vector[0], 6), round(vector[1], 6), round(vector[2], 6)]


def build_loops(model, frame):
    raw = []
    max_gap = 0.0
    for bound_id in frame["bounds"]:
        segments, gap = loop_from_face(
            model, bound_id, frame["origin"], frame["x"], frame["y"]
        )
        max_gap = max(max_gap, gap)
        points = []
        compiled = []
        for flat, meta, _start3 in segments:
            if points and flat and dist2(points[-1], flat[0]) <= (CHAIN_TOL_M ** 2):
                start_i = len(points) - 1
                points.extend(flat[1:])
            else:
                start_i = len(points)
                points.extend(flat)
            end_i = len(points) - 1
            compiled.append((start_i, end_i, meta))
        points = points  # metres in the plane
        raw.append((points, compiled))
    if not raw:
        raise ValueError("face has no bounds")
    areas = [abs(signed_area(pts)) for pts, _ in raw]
    outer_index = max(range(len(areas)), key=lambda i: areas[i])
    return raw, outer_index, max_gap


def orient_plate(model, face_a, face_b):
    """Return 2D loops on face_a, with the normal pointing toward face_b."""
    frame = dict(face_a)
    delta = dot(sub(face_b["origin"], frame["origin"]), frame["normal"])
    if delta < 0.0:
        # Point the normal at the opposite face. Flipping y keeps the basis
        # right-handed, and the loops are projected with this frame below.
        frame["normal"] = scale(frame["normal"], -1.0)
        frame["y"] = scale(frame["y"], -1.0)
        delta = -delta
    raw, outer_index, gap = build_loops(model, frame)
    loops = []
    for index, (points, compiled) in enumerate(raw):
        points = dedupe(points)
        area = signed_area(points)
        kind = "outer" if index == outer_index else "hole"
        if kind == "outer" and area < 0.0:
            points.reverse()
            area = -area
        elif kind == "hole" and area > 0.0:
            points.reverse()
            area = -area
        segment_out = []
        # Segments were indexed before dedupe/reverse, so publish points only.
        # Arc metadata is recovered from the un-indexed meta of each segment
        # when the segment is a single arc loop (a round hole) or a line.
        for _i0, _i1, meta in compiled:
            if meta["type"] == "arc":
                segment_out.append(meta)
            elif meta["type"] == "ellipse":
                segment_out.append(meta)
            elif meta["type"] == "line":
                segment_out.append(meta)
            else:
                segment_out.append({"type": "spline"})
        loops.append(
            {
                "kind": kind,
                "points": points,
                "area": area,
                "segments": segment_out,
            }
        )
    return frame, loops, delta, gap


def plane_record(frame, loops, thickness, locked_outer):
    out_loops = []
    for loop in loops:
        pts = [mm_pt(p) for p in loop["points"]]
        # Drop repeats created by rounding.
        cleaned = []
        for pt in pts:
            if not cleaned or pt != cleaned[-1]:
                cleaned.append(pt)
        if len(cleaned) > 2 and cleaned[0] == cleaned[-1]:
            cleaned.pop()
        locked = True if loop["kind"] == "hole" else locked_outer
        out_loops.append(
            {
                "kind": loop["kind"],
                "locked": locked,
                "points": cleaned,
            }
        )
    return {
        "thickness": round(thickness * 1000.0, 4),
        "plane": {
            "origin": mm_pt3(frame["origin"]),
            "x": mm_vec(frame["x"]),
            "y": mm_vec(frame["y"]),
            "normal": mm_vec(frame["normal"]),
        },
        "loops": out_loops,
    }


def mm_pt3(point):
    return [mm(point[0]), mm(point[1]), mm(point[2])]


def planar_faces(model, solid_id):
    _typ, args = model.args(solid_id)
    shell_id = ref_of(args[1])
    _st, sargs = model.args(shell_id)
    face_ids = refs_of(sargs[1])
    faces = []
    other = {}
    for fid in face_ids:
        _ft, fargs = model.args(fid)
        surface_id = ref_of(fargs[2])
        stored = model.e.get(surface_id)
        styp = stored[0] if stored else "MISSING"
        other[styp] = other.get(styp, 0) + 1
        frame = face_frame(model, fid)
        if frame is None:
            continue
        # Area from a quick sample of the first bound, used only to rank faces.
        try:
            raw, outer_index, _gap = build_loops(model, frame)
        except Exception:
            continue
        area = abs(signed_area(raw[outer_index][0]))
        frame["area"] = area
        frame["id"] = fid
        faces.append(frame)
    return faces, other, len(face_ids)


def pick_plate(faces):
    """Choose the parallel pair separated by the stock thickness.

    A thin strip can have a side wall with more area than its front face, so
    the pair is selected by gap first and area second.
    """
    if len(faces) < 2:
        return None, "fewer than two planar faces"
    nominal = NOMINAL_MM / 1000.0
    best = None
    nearest = None
    for i, face_a in enumerate(faces):
        for face_b in faces[i + 1 :]:
            if dot(face_a["normal"], face_b["normal"]) > -0.999:
                continue
            gap = abs(dot(sub(face_b["origin"], face_a["origin"]), face_a["normal"]))
            area = min(face_a["area"], face_b["area"])
            if nearest is None or abs(gap - nominal) < abs(nearest[0] - nominal):
                nearest = (gap, area)
            if abs(gap - nominal) > THICKNESS_TOL_M:
                continue
            if best is None or area > best[0]:
                primary, mate = face_a, face_b
                if mate["area"] > primary["area"]:
                    primary, mate = mate, face_a
                best = (area, primary, mate, gap)
    if best is None:
        if nearest is None:
            return None, "no opposite planar faces"
        gap_mm = nearest[0] * 1000.0
        return None, f"no face pair near {NOMINAL_MM} mm (closest opposite gap {gap_mm:.3f} mm)"
    _area, primary, mate, gap = best
    return (primary, mate, gap), None


def role_of(name):
    if name in FACE_NAMES:
        return "face"
    if name in WALL_NAMES:
        return "wall"
    return "mechanism"


def extract_named(model, solid_id, name):
    faces, surfaces, face_count = planar_faces(model, solid_id)
    picked, problem = pick_plate(faces)
    info = {
        "name": name,
        "solid": solid_id,
        "faces": face_count,
        "surfaces": surfaces,
        "planar_faces": len(faces),
    }
    if picked is None:
        info["reason"] = problem
        return None, info
    primary, mate, gap = picked
    if problem:
        info["reason"] = problem
        info["thickness_mm"] = round(gap * 1000.0, 4)
        return None, info
    frame, loops, thickness, chain_gap = orient_plate(model, primary, mate)
    info["thickness_mm"] = round(thickness * 1000.0, 4)
    info["chain_gap_mm"] = round(chain_gap * 1000.0, 4)
    info["outer_area_mm2"] = round(abs(loops[0]["area"]) * 1e6, 2) if False else None
    outer = next(loop for loop in loops if loop["kind"] == "outer")
    info["outer_area_mm2"] = round(abs(outer["area"]) * 1e6, 2)
    info["holes"] = sum(1 for loop in loops if loop["kind"] == "hole")
    info["points"] = sum(len(loop["points"]) for loop in loops)
    if chain_gap > 0.0002:
        info["warning"] = f"edge gap {chain_gap * 1000.0:.3f} mm"
    return (frame, loops, thickness), info


def slug(name, seen):
    base = name.strip().lower().replace(" ", "-")
    if base not in seen:
        seen.add(base)
        return base, name
    n = 2
    while f"{base}-{n}" in seen:
        n += 1
    ident = f"{base}-{n}"
    seen.add(ident)
    return ident, f"{name} {n}"


def write_preview(path, parts):
    # Lay each plate's own 2D profile in a grid, millimetres scaled to pixels.
    cell = 220
    cols = 6
    pad = 16
    rows = (len(parts) + cols - 1) // cols
    width = cols * cell
    height = rows * cell + 8
    chunks = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#111"/>',
    ]
    colors = {"face": "#7eb6ff", "wall": "#f0c674", "mechanism": "#b5e48c"}
    for index, part in enumerate(parts):
        col = index % cols
        row = index // cols
        ox = col * cell + pad
        oy = row * cell + pad
        loops = part["loops"]
        pts = [p for loop in loops for p in loop["points"]]
        if not pts:
            continue
        minx = min(p[0] for p in pts)
        miny = min(p[1] for p in pts)
        maxx = max(p[0] for p in pts)
        maxy = max(p[1] for p in pts)
        span = max(maxx - minx, maxy - miny, 1.0)
        scale = (cell - pad * 2) / span
        color = colors.get(part["role"], "#fff")
        chunks.append(
            f'<g transform="translate({ox:.1f} {oy + (cell - pad * 2):.1f}) scale({scale:.5f} {-scale:.5f}) '
            f'translate({-minx:.4f} {-miny:.4f})">'
        )
        for loop in loops:
            d = " ".join(
                ("M" if i == 0 else "L") + f"{p[0]:.4f} {p[1]:.4f}"
                for i, p in enumerate(loop["points"])
            )
            d += " Z"
            fill = color if loop["kind"] == "outer" else "#111"
            chunks.append(
                f'<path d="{d}" fill="{fill}" fill-rule="evenodd" stroke="{color}" stroke-width="{0.4 / scale:.4f}"/>'
            )
        chunks.append("</g>")
        label_x = col * cell + 8
        label_y = row * cell + 14
        chunks.append(
            f'<text x="{label_x}" y="{label_y}" fill="#eee" font-size="11" '
            f'font-family="sans-serif">{part["name"]}</text>'
        )
    chunks.append("</svg>")
    path.write_text("\n".join(chunks), encoding="utf-8")


def main():
    step_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_STEP
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_OUT
    print(f"reading {step_path}", flush=True)
    entities = parse_step(step_path)
    model = Model(entities)

    solids = []
    for eid, (typ, body) in entities.items():
        if typ != "MANIFOLD_SOLID_BREP":
            continue
        args = split_args(body)
        solids.append((eid, unquote(args[0])))

    print(f"found {len(solids)} solids", flush=True)
    seen = set()
    parts = []
    rejected = []
    hardware = []

    wanted = []
    for eid, name in solids:
        if name in LASER_NAMES:
            wanted.append((eid, name, "laser"))
        elif name in CHECK_HARDWARE:
            wanted.append((eid, name, "hardware"))

    for eid, name, kind in wanted:
        print(f"extracting {name} (#{eid})", flush=True)
        try:
            plate, info = extract_named(model, eid, name)
        except Exception as exc:
            info = {"name": name, "solid": eid, "reason": f"{type(exc).__name__}: {exc}"}
            plate = None
        if kind == "hardware":
            info["excluded"] = True
            if plate is not None:
                info["reason"] = "named hardware, not exported as a laser plate"
            hardware.append(info)
            continue
        if plate is None:
            rejected.append(info)
            continue
        frame, loops, thickness = plate
        ident, display = slug(name, seen)
        role = role_of(name)
        # Face silhouettes can move later. Holes, walls, and mechanism stay fixed.
        locked_outer = role != "face"
        geometry = plane_record(frame, loops, thickness, locked_outer)
        record = {
            "id": ident,
            "name": display,
            "role": role,
            "sourceSolid": eid,
        }
        if info.get("warning"):
            record["warning"] = info["warning"]
        record.update(geometry)
        parts.append(record)
        print(
            f"  {display}: {record['thickness']} mm, {info['holes']} holes, "
            f"{info['points']} pts, area {info['outer_area_mm2']} mm^2, "
            f"chain gap {info['chain_gap_mm']} mm",
            flush=True,
        )

    payload = {
        "units": "mm",
        "source": step_path.name,
        "thicknessNominal": NOMINAL_MM,
        "notes": [
            "Points are millimetres in the part plane. A loop is closed back to its first point.",
            "Outer loops are counter-clockwise and holes are clockwise when looking along the plane normal.",
            "The solid lies between the plane origin and origin + normal * thickness.",
            "Face outer contours are unlocked. Holes, walls, and mechanism plates are locked.",
            "In this assembly the face plates are stacked along Y. Top and bottom point along Z, and the side walls point along X.",
            "Part 1 is the servo horn and is excluded with the servos, screws, and PCB.",
        ],
        "parts": parts,
        "rejected": rejected,
        "hardwareChecked": hardware,
    }
    out_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    preview = DEFAULT_PREVIEW
    write_preview(preview, parts)
    print(f"wrote {out_path} ({len(parts)} parts)", flush=True)
    print(f"wrote {preview}", flush=True)
    if rejected:
        print("rejected:", flush=True)
        for item in rejected:
            print(f"  {item['name']}: {item.get('reason')}", flush=True)


if __name__ == "__main__":
    main()
