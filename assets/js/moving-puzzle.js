// A puzzle that comes apart with slides and turns, drawn like the glTF files
// BurrTools writes. model: see assets/models/pirouette.js.
// Returns { object, set(t) }: a 3D object of size 1 around its centre, and what
// shows it at t from 0 (assembled) to 1 (apart). A piece that leaves gets
// smaller from the distance reach on, and at gone there is nothing left of it.
// Returns the pieces too.
window.MovingPuzzle = function (THREE, model, reach, gone) {
  "use strict";
  var AWAY = 8;                          // how far a piece leaves, in cubes
  var SMOOTH = Math.cos(Math.PI / 3);    // edges sharper than 60 degrees stay sharp
  var AXES = { x: [1, 2], y: [2, 0], z: [0, 1] };

  // ---------- the pieces ----------

  // Each corner's normal is the mean of the triangles around its point, by area
  function piece(p) {
    var positions = [], normals = [], around = [], triangles = [], i;
    function point(n) { return new THREE.Vector3().fromArray(p.v, 3 * n); }
    for (i = 0; i < p.t.length; i += 3) {
      var a = point(p.t[i]), area = point(p.t[i + 1]).sub(a).cross(point(p.t[i + 2]).sub(a));
      var triangle = { area: area, normal: area.clone().normalize() };
      triangles.push(triangle);
      for (var k = 0; k < 3; k++) (around[p.t[i + k]] = around[p.t[i + k]] || []).push(triangle);
    }
    p.t.forEach(function (n, corner) {
      var own = triangles[Math.floor(corner / 3)], sum = new THREE.Vector3();
      around[n].forEach(function (t) { if (t.normal.dot(own.normal) >= SMOOTH) sum.add(t.area); });
      sum.normalize();
      positions.push(p.v[3 * n], p.v[3 * n + 1], p.v[3 * n + 2]);
      normals.push(sum.x, sum.y, sum.z);
    });
    var geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.computeBoundingSphere();
    var mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.6 }));
    mesh.material.color.fromArray(p.colour);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  // ---------- the moves ----------

  var pieces = model.pieces.map(piece);

  // What step s has done to its pieces when a share f of it is over
  function motion(s, f) {
    var m = new THREE.Matrix4();
    if (!s.way) {
      var d = f * (s.away ? AWAY : 1);
      return m.makeTranslation(s.d[0] * d, s.d[1] * d, s.d[2] * d);
    }
    var w = s.way, i = 3, angle = f * w[w.length - 3];
    while (i < w.length - 3 && Math.abs(w[i]) < Math.abs(angle)) i += 3;
    var part = (angle - w[i - 3]) / (w[i] - w[i - 3]), u = AXES[s.axis][0], v = AXES[s.axis][1];
    var pivot = [0, 0, 0], to = [0, 0, 0], axis = new THREE.Vector3();
    pivot[u] = s.at[0]; pivot[v] = s.at[1];
    to[u] = pivot[u] + w[i - 2] + part * (w[i + 1] - w[i - 2]);
    to[v] = pivot[v] + w[i - 1] + part * (w[i + 2] - w[i - 1]);
    axis[s.axis] = 1;
    return m.makeTranslation(to[0], to[1], to[2])
      .multiply(new THREE.Matrix4().makeRotationAxis(axis, angle))
      .multiply(new THREE.Matrix4().makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  }

  // before[n][i]: where piece i is before step n; ends[n]: when step n is over
  var before = [pieces.map(function () { return new THREE.Matrix4(); })], ends = [], total = 0;
  model.steps.forEach(function (s, n) {
    before.push(before[n].map(function (m, i) {
      return s.p.indexOf(i) < 0 ? m : motion(s, 1).multiply(m);
    }));
    ends.push(total += s.way ? 2.2 : s.away ? 1.8 : 1);
  });

  function set(t) {
    var time = Math.max(0, Math.min(1, t)) * total, n = 0;
    while (n < ends.length - 1 && time > ends[n]) n++;
    var start = n ? ends[n - 1] : 0, f = (time - start) / (ends[n] - start);
    f = f * f * (3 - 2 * f);
    var middle = new THREE.Vector3(0.5, 0.5, 0.5).multiplyScalar(model.size);
    pieces.forEach(function (mesh, i) {
      mesh.matrix.copy(before[n][i]);
      if (model.steps[n].p.indexOf(i) >= 0) mesh.matrix.premultiply(motion(model.steps[n], f));
      var ball = mesh.geometry.boundingSphere, c = ball.center;
      var far = (c.clone().applyMatrix4(mesh.matrix).distanceTo(middle) + ball.radius) / model.size;
      var left = Math.max(1e-3, Math.min(1, (gone - far) / (gone - reach)));
      if (left < 1) mesh.matrix
        .multiply(new THREE.Matrix4().makeTranslation(c.x * (1 - left), c.y * (1 - left), c.z * (1 - left)))
        .multiply(new THREE.Matrix4().makeScale(left, left, left));
      mesh.visible = left > 0.01 && !model.steps.some(function (s, k) {
        return s.away && s.p.indexOf(i) >= 0 && (k < n || (k === n && f > 0.999));
      });
    });
  }

  // The grid's z points up here, as in the glTF files
  var centred = new THREE.Group(), object = new THREE.Group();
  pieces.forEach(function (mesh) { centred.add(mesh); });
  centred.position.set(-0.5, -0.5, 0.5);
  centred.rotation.x = -Math.PI / 2;
  centred.scale.setScalar(1 / model.size);
  object.add(centred);
  set(0);
  return { object: object, set: set, pieces: pieces };
};
