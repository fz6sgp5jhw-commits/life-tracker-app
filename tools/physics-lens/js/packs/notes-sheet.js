// The Equation sheet as the student's own exam formula sheet: its chapters, groups, names and notation, in its order.
// Each row: f (the sheet's form; _x or _{..} is a subscript, ^{..} a superscript), name (defaults to the group's title),
// says (what it says, plain words), when (finishes “Use it when …”), eqs (the app's lines that are this formula
// written with a problem's own symbols; the solver keeps them exactly as they are in mech.js EQS), app (a note when the
// app uses the idea but has no line for it). A row with no eqs and no app note is shown as not in the app yet.
// App lines that are not on the sheet (shortcuts) are hidden, unless the open problem's own steps add them.
// Plain text only: the sheet card builds it with textContent.

export const SHEET = [
  { ch: 'Useful mathematical relations', groups: [
    { title: 'Quadratic formula', rows: [
      { f: 'If ax² + bx + c = 0, x = (−b ± √(b² − 4ac)) / 2a', says: 'The two roots of a quadratic. Physics keeps the root that makes sense (a positive time, say) and says why the other is rejected.', when: 'an unknown appears both squared and plain, such as t in x = x_0 + v_0x t + ½ a_x t²', app: 'The app solves these itself and lists the root it rejects.' },
    ] },
    { title: 'Geometry', rows: [
      { f: 'Area of triangle = ½ × base × height', says: 'Half the rectangle the triangle fits in.', when: 'you need the area under a straight-line graph (work from F–x, impulse from F–t)' },
      { f: 'Area of circle = πr²', says: 'The area inside a circle of radius r.', when: 'a cross-section or a flat disc’s area is needed' },
      { f: 'Surface area of cylinder = 2πrh + 2πr²', says: 'The curved side plus the two ends.', when: 'the outside area of a can or a pipe is needed' },
      { f: 'Surface area of sphere = 4πr²', says: 'The area of a ball’s surface.', when: 'the outside area of a ball is needed' },
      { f: 'Volume of cylinder = πr²h', says: 'End area times length.', when: 'a cylinder’s volume is needed (its mass from a density, say)' },
      { f: 'Volume of sphere = 4/3 πr³', says: 'The volume of a ball.', when: 'a ball’s volume is needed' },
    ] },
  ] },

  { ch: 'Chapter 1: Units, Physical Quantities, and Vectors', groups: [
    { title: 'Vector magnitude and direction', rows: [
      { name: 'Components', f: 'A⃗ = A_x î + A_y ĵ = (A_x, A_y)', says: 'A vector is its x part plus its y part.', when: 'a vector points at an angle and you want to work along x and y separately' },
      { name: 'Magnitude', f: '|A⃗| = √(A_x² + A_y²)', says: 'The length of a vector from its two parts at right angles (Pythagoras).', when: 'you know the x and y parts and want the size', eqs: ['EX8', 'E11', 'GEO1'] },
      { name: 'Direction', f: 'θ = arctan(A_y / A_x)', says: 'The angle counter-clockwise from the +x axis. arctan only gives −90° to 90°: if A_x < 0, add 180°.', when: 'you know the x and y parts and want the angle', eqs: ['EX9', 'EX10', 'EX11'] },
      { name: 'Components from size and angle', f: 'A_x = A cos θ;  A_y = A sin θ', says: 'The x part is the size times cos θ, the y part the size times sin θ, with θ from the +x axis.', when: 'you know a vector’s size and angle and want its parts', eqs: ['EX2', 'EX3', 'EX4', 'EX5'] },
    ] },
    { title: 'Vector addition and multiplication', rows: [
      { name: 'Adding vectors', f: 'R⃗ = A⃗ + B⃗ = (A_x + B_x) î + (A_y + B_y) ĵ', says: 'Add vectors part by part: R_x = A_x + B_x and R_y = A_y + B_y.', when: 'two or more vectors combine (forces, displacements, momenta)' },
      { name: 'A number times a vector', f: 'cA⃗ = cA_x î + cA_y ĵ', says: 'Scaling a vector scales each part.', when: 'a vector is multiplied by a number (m v⃗, say)' },
    ] },
    { title: 'Products of vectors', rows: [
      { name: 'The dot product', f: 'A⃗ · B⃗ = A_x B_x + A_y B_y + A_z B_z = |A⃗||B⃗| cos φ', says: 'A number: how much one vector runs along the other. φ is the angle between them.', when: 'you need work (F⃗ · s⃗) or the angle between two vectors' },
      { name: 'The cross product (size)', f: '|A⃗ × B⃗| = |A⃗||B⃗| sin φ', says: 'Its size uses sin of the angle between them; its direction is from the right-hand rule.', when: 'you need a torque or an angular momentum’s size' },
      { name: 'The cross product (parts)', f: 'A⃗ × B⃗ = (A_y B_z − A_z B_y) î + (A_z B_x − A_x B_z) ĵ + (A_x B_y − A_y B_x) k̂', says: 'The cross product from the parts (the determinant of î ĵ k̂ over the two vectors).', when: 'the vectors are given in parts rather than size and angle' },
    ] },
  ] },

  { ch: 'Chapter 2: Motion Along a Straight Line', groups: [
    { title: 'Understanding change', rows: [
      { f: 'ΔQ = Q_2 − Q_1', says: 'A change is always final minus initial.', when: 'any quantity changes (Δx, Δv, ΔK)' },
    ] },
    { title: 'Average velocity, instantaneous velocity, and acceleration', rows: [
      { name: 'Average velocity', f: 'v_{av-x} = Δx / Δt', says: 'Displacement divided by the time it took.', when: 'you want the average over an interval' },
      { name: 'Instantaneous velocity', f: 'v_x = dx/dt', says: 'Velocity is the slope of position against time.', when: 'x is given as a function of t' },
      { name: 'Average acceleration', f: 'a_{av-x} = Δv_x / Δt', says: 'Change in velocity divided by the time it took.', when: 'you want the average over an interval' },
      { name: 'Instantaneous acceleration', f: 'a_x = dv_x/dt = d²x/dt²', says: 'Acceleration is the slope of velocity against time.', when: 'v (or x) is given as a function of t' },
    ] },
    { title: 'Motion with constant acceleration', rows: [
      { f: 'v_x = v_0x + a_x t', says: 'Velocity changes by a for every second.', when: 'a is constant and you don’t know or need the displacement', eqs: ['X1'] },
      { f: 'x = x_0 + v_0x t + ½ a_x t²', says: 'Position after a time t, starting at x_0 with velocity v_0x.', when: 'a is constant and you don’t know or need the final velocity', eqs: ['X2'] },
      { f: 'v_x² = v_0x² + 2a_x (x − x_0)', says: 'Links speeds and distance without the time.', when: 'a is constant and the time isn’t given or asked', eqs: ['X3'] },
      { f: 'x − x_0 = ½ (v_0x + v_x) t', says: 'Displacement is the average velocity times the time.', when: 'a is constant and you don’t know or need a', eqs: ['X4'] },
    ] },
    { title: 'Velocity and position by integration', rows: [
      { f: 'v_x = v_0x + ∫_0^{t} a_x dt', says: 'The change in velocity is the area under a against t.', when: 'a changes with time (a function or a graph)' },
      { f: 'x = x_0 + ∫_0^{t} v_x dt', says: 'The change in position is the area under v against t.', when: 'v changes with time' },
    ] },
    { title: 'Free fall', rows: [
      { f: 'a_x = 0 m/s²;  a_y = −g = −9.8 m/s²', says: 'In free fall only gravity acts: no sideways acceleration, g downward (+y is up).', when: 'something flies or falls with no air resistance' },
    ] },
  ] },

  { ch: 'Chapter 3: Motion in Two or Three Dimensions', groups: [
    { title: 'Position, velocity, and acceleration vectors', rows: [
      { name: 'Position', f: 'r⃗ = x î + y ĵ + z k̂', says: 'Where the object is, as a vector from the origin.', when: 'motion is in a plane or in space' },
      { name: 'Velocity', f: 'v⃗_av = Δr⃗/Δt;  v⃗ = dr⃗/dt', says: 'Velocity is the rate of change of the position vector.', when: 'r⃗ is given as a function of t' },
      { name: 'Acceleration', f: 'a⃗_av = Δv⃗/Δt;  a⃗ = dv⃗/dt', says: 'Acceleration is the rate of change of the velocity vector.', when: 'v⃗ is given as a function of t' },
      { name: 'By parts', f: 'v_x = dx/dt, v_y = dy/dt, v_z = dz/dt;  a_x = dv_x/dt, a_y = dv_y/dt, a_z = dv_z/dt', says: 'Each direction is differentiated on its own.', when: 'the motion is given part by part' },
    ] },
    { title: 'Projectile motion', rows: [
      { f: 'x = x_0 + (v_0 cos α_0) t', says: 'Sideways the speed stays v_0 cos α_0.', when: 'a projectile, no air resistance' },
      { f: 'y = y_0 + (v_0 sin α_0) t − ½ g t²', says: 'Upward it starts at v_0 sin α_0 and gravity slows it.', when: 'a projectile, no air resistance' },
      { f: 'v_x = v_0 cos α_0', says: 'The sideways velocity never changes.', when: 'a projectile, no air resistance' },
      { f: 'v_y = v_0 sin α_0 − g t', says: 'The upward velocity drops by g every second.', when: 'a projectile, no air resistance' },
    ] },
    { title: 'Uniform circular motion', rows: [
      { f: 'a_rad = v²/R = 4π²R/T²', says: 'Moving in a circle at steady speed still accelerates, toward the centre. T is the time for one lap.', when: 'something goes round a circle at constant speed' },
    ] },
  ] },

  { ch: 'Chapter 4: Newton’s Laws of Motion', groups: [
    { title: 'Forces in equilibrium', rows: [
      { f: 'ΣF⃗ = 0', says: 'Nothing accelerates, so the forces cancel in every direction (ΣF_x = 0, ΣF_y = 0).', when: 'at rest or moving at constant velocity, or along a direction with no acceleration', eqs: ['I3', 'P3', 'HK1', 'LV1', 'LV3', 'LV8', 'PI3', 'PI4', 'LD1'] },
    ] },
    { title: 'Newton’s second law', rows: [
      { f: 'ΣF⃗ = m a⃗;  ΣF_x = m a_x;  ΣF_y = m a_y;  ΣF_z = m a_z', says: 'The net force on a body equals its mass times its acceleration, direction by direction. Add the forces first, with signs from your axis.', when: 'a body accelerates and you know (or want) the forces on it; write one per body', eqs: ['I5d', 'I5u', 'I6', 'N1', 'P5', 'P5f', 'P6', 'D5', 'D10', 'RF1', 'WK3', 'LV2', 'LV7', 'LV6', 'IH1', 'PI1', 'PI1f', 'PI2f', 'PI6'] },
    ] },
    { title: 'Newton’s third law', rows: [
      { f: 'F⃗_{A on B} = −F⃗_{B on A}', says: 'Two bodies push on each other equally hard in opposite directions; the forces act on different bodies.', when: 'two bodies touch, pull or collide', eqs: ['IM6'] },
    ] },
    { title: 'Mass and weight', rows: [
      { f: 'w = mg', says: 'Weight: gravity pulls straight down with a force proportional to mass.', when: 'near Earth’s surface', eqs: ['N2', 'P1', 'P2'] },
    ] },
  ] },

  { ch: 'Chapter 5: Applying Newton’s Laws', groups: [
    { title: 'Tilted axes', rows: [
      { f: 'A_∥ = A_x = A cos(α);  A_⊥ = A_y = A sin(α)', says: 'Split a vector along and across a slope. Here α is measured from the tilted +x axis; from the ramp angle θ, weight splits into W sin θ along the slope and W cos θ into it.', when: 'a body is on a ramp: tilt the axes to match it', eqs: ['I1', 'I2', 'GEO4', 'LV4'] },
    ] },
    { title: 'Friction', rows: [
      { name: 'Kinetic friction', f: 'f_k = μ_k n', says: 'Sliding friction grows with how hard the surfaces press together (n is the normal force).', when: 'surfaces slide over each other', eqs: ['I4', 'P4', 'Q1', 'Q2', 'PI5'] },
      { name: 'Static friction', f: 'f_s ≤ μ_s n', says: 'Static friction is whatever holding still needs, up to μ_s n.', when: 'surfaces don’t slide (a block at rest, a wheel rolling without slipping)', app: 'The app checks this limit itself when a block stays put.', eqs: ['LV5'] },
    ] },
    { title: 'Fluid resistance and terminal speed', rows: [
      { name: 'Low speed', f: 'f = kv;  v_t = mg/k', says: 'Drag grows with speed; it stops growing the speed once drag equals weight.', when: 'a small or slow object moves through a fluid' },
      { name: 'High speed', f: 'f = Dv²;  v_t = √(mg/D)', says: 'Drag grows with speed squared; terminal speed is where it equals weight.', when: 'a large or fast object moves through air' },
    ] },
    { title: 'Dynamics of circular motion', rows: [
      { f: 'ΣF = m a_rad = m v²/R = m (4π²R/T²)', says: 'Going round a circle needs a net force toward the centre.', when: 'a body moves in a circle (a car on a curve, a ball on a string)' },
    ] },
  ] },

  { ch: 'Chapter 6: Work and Kinetic Energy', groups: [
    { title: 'Work', rows: [
      { f: 'W = Fs cos φ = F⃗ · s⃗', says: 'Work is the force times the displacement times cos of the angle between them. Friction against the motion does negative work (φ = 180°).', when: 'a constant force acts along a straight path', eqs: ['WK1', 'EW8'] },
      { f: 'W = ∫_{x1}^{x2} F_x dx', says: 'Work is the area under the force against position.', when: 'the force changes with position (a function or a graph)', eqs: ['GA1', 'GA2', 'GA3'] },
    ] },
    { title: 'Work–energy theorem', rows: [
      { f: 'K = ½ m v²', says: 'Kinetic energy: the energy of motion.', when: 'a body moves and you need its energy', eqs: ['EW2', 'EW3', 'EN6'] },
      { f: 'W_tot = K_2 − K_1 = ΔK', says: 'The total work on a body is its change in kinetic energy.', when: 'you know the work and want a speed, or the reverse', eqs: ['EN2'] },
    ] },
    { title: 'Power', rows: [
      { f: 'P_av = ΔW / Δt', says: 'Average power is work divided by the time it took.', when: 'work is done over a time', eqs: ['WK2'] },
      { f: 'P = dW/dt', says: 'Power is the rate of doing work.', when: 'the work changes with time' },
    ] },
  ] },

  { ch: 'Chapter 7: Potential Energy and Energy Conservation', groups: [
    { title: 'Gravitational potential energy', rows: [
      { f: 'U_g = m g y', says: 'Stored energy from height: y is measured from a level you choose as zero.', when: 'a body changes height near Earth', eqs: ['EW4', 'EW5', 'EN3', 'EN4', 'EN9'] },
      { f: 'W_g = −(U_g2 − U_g1) = −ΔU_g', says: 'Gravity’s work is minus the change in its potential energy.', when: 'you want gravity’s work without the path' },
    ] },
    { title: 'Elastic potential energy', rows: [
      { f: 'U_s = ½ k x²', says: 'Stored energy in a spring stretched or squeezed by x from its relaxed length.', when: 'an ideal spring is stretched or compressed', eqs: ['EW6', 'EW7'] },
      { f: 'W_s = −(U_s2 − U_s1) = −ΔU_s', says: 'The spring’s work is minus the change in its potential energy.', when: 'you want the spring’s work' },
    ] },
    { title: 'Conservation of energy', rows: [
      { f: 'K_1 + U_1 + W_other = K_2 + U_2', says: 'Energy at the start plus the work of other forces (friction, pushes) is the energy at the end.', when: 'you link speeds and heights (or stretches) at two moments, without the time', eqs: ['EN1', 'EW1', 'MO4'] },
      { f: 'ΔK + ΔU + ΔU_int = 0', says: 'Energy lost to friction goes into internal energy; the total doesn’t change.', when: 'friction heats things and you track all the energy' },
    ] },
    { title: 'Force and potential energy', rows: [
      { f: 'F_x(x) = −dU(x)/dx', says: 'The force points downhill on the energy graph.', when: 'U(x) is given and you want the force' },
      { f: 'F⃗ = −(∂U/∂x î + ∂U/∂y ĵ + ∂U/∂z k̂) = −∇⃗U', says: 'The same in three dimensions: the force is minus the gradient of U.', when: 'U depends on several coordinates' },
    ] },
  ] },

  { ch: 'Chapter 8: Momentum, Impulse, and Collisions', groups: [
    { title: 'Momentum and impulse', rows: [
      { name: 'Momentum', f: 'p⃗ = m v⃗', says: 'Momentum is mass times velocity, a vector.', when: 'you need a body’s momentum' },
      { name: 'Newton’s second law (momentum)', f: 'ΣF⃗ = dp⃗/dt', says: 'The net force is the rate of change of momentum.', when: 'mass or velocity changes with time' },
      { name: 'Impulse (constant force)', f: 'J⃗ = ΣF⃗ Δt = Δp⃗', says: 'A force over a time changes the momentum by that much (signs from directions).', when: 'a force acts for a short, known time (a hit, a kick)', eqs: ['IM1', 'IM2', 'IM7'] },
      { name: 'Impulse (varying force)', f: 'J⃗ = ∫_{t1}^{t2} F⃗ dt', says: 'Impulse is the area under the force against time.', when: 'the force changes during the hit (a force–time graph)', eqs: ['IM3', 'IM4', 'IM5'] },
    ] },
    { title: 'Conservation of momentum', rows: [
      { f: 'P⃗ = p⃗_A + p⃗_B + … = m_A v⃗_A + m_B v⃗_B + …;  if ΣF⃗ = 0, P⃗ = constant', says: 'With no net outside force, the total momentum before equals the total after, in x and in y separately.', when: 'bodies collide, stick or explode', eqs: ['MO1', 'MO5', 'MO6', 'MO7', 'MO8', 'EX6', 'EX7'] },
    ] },
    { title: 'Elastic collision, special case', rows: [
      { f: 'v_B1x = 0;  v_A2x = (m_A − m_B)/(m_A + m_B) · v_A1x;  v_B2x = 2m_A/(m_A + m_B) · v_A1x', says: 'A hits B at rest on a line and no kinetic energy is lost: these give both speeds after.', when: 'an elastic collision on a line with B at rest' },
    ] },
  ] },

  { ch: 'Chapter 9: Rotation of Rigid Bodies', groups: [
    { title: 'Angular velocity and acceleration', rows: [
      { name: 'Angular velocity', f: 'ω_{av-z} = Δθ/Δt;  ω_z = dθ/dt', says: 'How fast the angle changes.', when: 'θ is given as a function of t' },
      { name: 'Angular acceleration', f: 'α_{av-z} = Δω_z/Δt;  α_z = dω_z/dt = d²θ/dt²', says: 'How fast the spin rate changes.', when: 'ω is given as a function of t', eqs: ['DW1'] },
    ] },
    { title: 'Motion with constant angular acceleration', rows: [
      { f: 'ω_z = ω_0z + α_z t', says: 'Spin rate changes by α every second.', when: 'α is constant and you don’t know or need the angle', eqs: ['E1'] },
      { f: 'θ = θ_0 + ω_0z t + ½ α_z t²', says: 'The angle turned after a time t.', when: 'α is constant and you don’t know or need the final ω', eqs: ['E2'] },
      { f: 'ω_z² = ω_0z² + 2α_z (θ − θ_0)', says: 'Links spin rates and angle without the time.', when: 'α is constant and the time isn’t given or asked', eqs: ['E3'] },
      { f: 'θ − θ_0 = ½ (ω_0z + ω_z) t', says: 'The angle is the average spin rate times the time.', when: 'α is constant and you don’t know or need α', eqs: ['E4'] },
    ] },
    { title: 'Links between linear and angular motion', rows: [
      { f: 's = rθ', says: 'Arc length is radius times angle (θ in radians).', when: 'a point on a turning body, or a rope unwinding', eqs: ['E6', 'D9'] },
      { f: 'v = rω', says: 'A point at radius r moves at rω (ω in rad/s).', when: 'a turning body, rolling without slipping, or a string that doesn’t slip', eqs: ['E7', 'RO1', 'RO8'] },
      { f: 'a_tan = rα', says: 'The along-the-path acceleration of a point at radius r.', when: 'the spin speeds up or slows down; also rolling without slipping', eqs: ['E8', 'D3', 'RO2'] },
      { f: 'a_rad = v²/r = ω² r', says: 'The toward-the-centre acceleration of a point at radius r.', when: 'a point goes round a circle', eqs: ['E9', 'E10'] },
    ] },
    { title: 'Moment of inertia', rows: [
      { f: 'I = m_1 r_1² + m_2 r_2² + … = Σ_i m_i r_i²', says: 'Each bit of mass times its distance from the axis squared, added up; parts about the same axis add.', when: 'the body is point masses, or is made of parts', eqs: ['J7', 'AM6', 'J10'] },
      { f: 'I = ∫ r² dm = ∫ r² ρ dV', says: 'The same sum for a smooth body.', when: 'the shape isn’t in the table' },
    ] },
    { title: 'Rotational kinetic energy', rows: [
      { f: 'K = ½ I ω²', says: 'The energy of spinning.', when: 'a body turns', eqs: ['EN5', 'EN8'] },
    ] },
    { title: 'Moments of inertia of various bodies', rows: [
      { name: 'Slender rod, axis through center', f: 'I = (1/12) M L²', says: 'A thin rod spun about its middle.', when: 'a rod turns about its centre', eqs: ['J1', 'J12'] },
      { name: 'Slender rod, axis through one end', f: 'I = (1/3) M L²', says: 'A thin rod spun about one end.', when: 'a rod turns about an end (a door, a hinged beam)', eqs: ['J2', 'J13'] },
      { name: 'Rectangular plate, axis through center', f: 'I = (1/12) M (a² + b²)', says: 'A flat plate spun about an axis through its centre, square to it.', when: 'a plate turns about its centre' },
      { name: 'Thin rectangular plate, axis along edge', f: 'I = (1/3) M a²', says: 'A plate spun about one edge.', when: 'a plate turns about an edge' },
      { name: 'Hollow cylinder', f: 'I = ½ M (R_1² + R_2²)', says: 'A thick tube about its own axis.', when: 'a tube with inner radius R_1 and outer R_2', eqs: ['J11'] },
      { name: 'Solid cylinder', f: 'I = ½ M R²', says: 'A solid disc or cylinder about its axis.', when: 'a disc, pulley or solid wheel', eqs: ['J3'] },
      { name: 'Thin-walled hollow cylinder', f: 'I = M R²', says: 'A ring or hoop: all the mass at radius R.', when: 'a hoop or a thin tube', eqs: ['J4'] },
      { name: 'Solid sphere', f: 'I = (2/5) M R²', says: 'A solid ball about its centre.', when: 'a solid ball', eqs: ['J5'] },
      { name: 'Thin-walled hollow sphere', f: 'I = (2/3) M R²', says: 'A hollow ball about its centre.', when: 'a thin shell', eqs: ['J6'] },
      { name: 'Parallel-axis theorem', f: 'I_P = I_cm + M d²', says: 'I about any axis is I about a parallel axis through the centre of mass plus M d².', when: 'the axis is not through the centre of mass (d = 0 when it is)', eqs: ['J8', 'J9'] },
    ] },
  ] },

  { ch: 'Chapter 10: Dynamics of Rotational Motion', groups: [
    { title: 'Torque (moment)', rows: [
      { f: 'τ = F l = r F sin φ = F_⊥ r', says: 'A force’s turning effect: force times lever arm. φ is the angle between r⃗ and F⃗.', when: 'a force acts away from the axis', eqs: ['D1'] },
      { f: 'τ⃗ = r⃗ × F⃗', says: 'Torque as a vector; in the xy-plane τ_z = x F_y − y F_x.', when: 'r⃗ and F⃗ are given in parts', eqs: ['CROSS1'] },
      { f: 'Στ_z = I α_z', says: 'Net torque equals moment of inertia times angular acceleration (Newton’s second law for turning).', when: 'a rigid body turns about a fixed axis or its centre of mass', eqs: ['D2', 'D4', 'RF2'] },
    ] },
    { title: 'Combined translation and rotation', rows: [
      { f: 'K = K_T + K_R = ½ M v_cm² + ½ I_cm ω²', says: 'A rolling body has the energy of moving plus the energy of spinning.', when: 'a body moves and turns at once (rolling)', eqs: ['EN7', 'RO3', 'RO5'] },
    ] },
    { title: 'Work and power in rotational motion', rows: [
      { f: 'W = ∫_{θ1}^{θ2} τ_z dθ', says: 'Work by a torque is the area under τ against θ.', when: 'the torque changes with angle' },
      { f: 'W = τ_z Δθ', says: 'A steady torque times the angle turned.', when: 'the torque is constant' },
      { f: 'W_tot = ΔK = ½ I ω_2² − ½ I ω_1²', says: 'Total work changes the spin energy.', when: 'you know the work and want ω, or the reverse' },
      { f: 'P = τ_z ω_z', says: 'Power is torque times spin rate.', when: 'a motor turns something at a steady rate' },
    ] },
    { title: 'Angular momentum', rows: [
      { f: 'L⃗ = r⃗ × p⃗ = r⃗ × m v⃗', says: 'A particle’s angular momentum about a point: L = r m v sin φ.', when: 'a particle moves past (or lands on) a turning body', eqs: ['AM3', 'AM7'] },
      { f: 'L⃗ = I ω⃗', says: 'A rigid body’s angular momentum.', when: 'a body rotates about an axis of symmetry', eqs: ['AM1', 'AM2'] },
      { f: 'Στ⃗ = dL⃗/dt', says: 'Net torque is the rate of change of angular momentum.', when: 'a torque acts over a time', eqs: ['AM5'] },
      { f: 'If Στ = 0, L⃗ = constant', says: 'With no net outside torque, angular momentum before equals after.', when: 'a skater pulls in their arms, a mass lands on a turntable', eqs: ['AM4'] },
    ] },
  ] },

  { ch: 'Chapter 11: Equilibrium', groups: [
    { title: 'Two conditions for equilibrium', rows: [
      { f: 'ΣF⃗ = 0;  Στ⃗ = 0', says: 'A body at rest has no net force and no net torque about any point.', when: 'a beam, ladder or sign is held still', app: 'Your drawn diagram writes Στ = 0 (see “From your diagram”).' },
    ] },
    { title: 'Center of gravity', rows: [
      { f: 'r⃗_cm = (m_1 r⃗_1 + m_2 r⃗_2 + m_3 r⃗_3 + …) / (m_1 + m_2 + m_3 + …)', says: 'The mass-weighted average position: gravity acts there.', when: 'a body is made of parts and you need where its weight acts' },
    ] },
  ] },

  { ch: 'Chapter 12: Fluid Mechanics', groups: [
    { title: 'Density', rows: [
      { f: 'ρ = m/V', says: 'Mass per volume.', when: 'mass and volume are linked' },
    ] },
    { title: 'Pressure with depth in a fluid', rows: [
      { f: 'p = dF_⊥/dA', says: 'Pressure is the push per area, square to the surface.', when: 'a force spreads over an area' },
      { f: 'p = p_0 + ρ g h', says: 'Pressure grows with depth h below the surface.', when: 'a fluid at rest' },
    ] },
    { title: 'Hydraulics (Pascal’s law)', rows: [
      { f: 'p = F_1/A_1 = F_2/A_2', says: 'The same pressure everywhere in the closed fluid: a small force on a small piston lifts a big one.', when: 'a hydraulic lift or press' },
    ] },
    { title: 'Buoyancy', rows: [
      { f: 'B = ρ_fluid V_displaced g', says: 'The upward push equals the weight of fluid pushed aside.', when: 'something floats or is under water' },
    ] },
    { title: 'Fluid flow', rows: [
      { f: 'dV/dt = A_1 v_1 = A_2 v_2', says: 'The same volume per second passes every cross-section: narrower means faster.', when: 'an incompressible fluid flows in a pipe' },
      { f: 'p + ρ g y + ½ ρ v² = constant', says: 'Bernoulli: pressure, height and speed energy per volume add to the same total along the flow.', when: 'steady flow, no friction' },
    ] },
  ] },

  { ch: 'Chapter 17: Temperature and Heat', groups: [
    { title: 'Temperature scales', rows: [
      { f: 'T_F = (9/5) T_C + 32°', says: 'Celsius to Fahrenheit.', when: 'converting temperatures' },
      { f: 'T_C = (5/9)(T_F − 32°)', says: 'Fahrenheit to Celsius.', when: 'converting temperatures' },
      { f: 'T_K = T_C + 273.15', says: 'Celsius to kelvin.', when: 'a gas law or any formula needs absolute temperature' },
    ] },
    { title: 'Heat and calorimetry', rows: [
      { f: 'Q = m c ΔT = n C ΔT', says: 'Heat to change temperature: mass (or moles) times specific (or molar) heat times the change.', when: 'something warms or cools without changing phase' },
      { f: 'Q = ±m L', says: 'Heat to melt, freeze, boil or condense, at a fixed temperature.', when: 'a phase change' },
    ] },
  ] },

  { ch: 'Chapter 18: Thermal Properties of Matter', groups: [
    { title: 'Ideal gases', rows: [
      { f: 'm_total = n M', says: 'Total mass is moles times molar mass.', when: 'linking mass and moles' },
      { f: 'M = N_A m', says: 'Molar mass is Avogadro’s number times one molecule’s mass.', when: 'linking a molecule’s mass and molar mass' },
      { name: 'Ideal-gas equation', f: 'pV = nRT', says: 'Pressure, volume and temperature of a gas are tied together.', when: 'a gas at low density (T in kelvin)' },
    ] },
    { title: 'Heat capacities', rows: [
      { f: 'C_V = (3/2) R', says: 'Molar heat capacity at constant volume.', when: 'an ideal monatomic gas' },
      { f: 'C_V = (5/2) R', says: 'Molar heat capacity at constant volume.', when: 'an ideal diatomic gas' },
    ] },
  ] },

  { ch: 'Chapter 19: The First Law of Thermodynamics', groups: [
    { title: 'Work and energy for ideal gas processes', rows: [
      { f: 'W = ∫_{V1}^{V2} p dV', says: 'The work a gas does is the area under p against V.', when: 'a gas expands or is compressed' },
      { f: 'ΔU = n C_V ΔT', says: 'An ideal gas’s internal energy depends only on its temperature.', when: 'any process of an ideal gas' },
    ] },
    { title: 'First law of thermodynamics', rows: [
      { f: 'ΔU = Q − W', says: 'Heat in minus work done by the gas is the change in internal energy.', when: 'any process' },
    ] },
    { title: 'Thermodynamic processes', rows: [
      { name: 'Isothermal process', f: 'ΔU = 0;  Q = W = nRT ln(V_2/V_1)', says: 'Constant temperature: all heat in becomes work.', when: 'T stays the same' },
      { name: 'Isochoric process', f: 'W = 0;  ΔU = Q;  Q = n C_V ΔT', says: 'Constant volume: no work, all heat changes U.', when: 'V stays the same' },
      { name: 'Isobaric process', f: 'W = p(V_2 − V_1);  Q = n C_P ΔT', says: 'Constant pressure.', when: 'p stays the same' },
    ] },
    { title: 'Heat capacities of an ideal gas', rows: [
      { f: 'C_p = C_V + R;  γ = C_p / C_V', says: 'Heating at constant pressure also does work, so it takes R more per mole.', when: 'you need C_p or γ' },
    ] },
    { title: 'Adiabatic processes for an ideal gas', rows: [
      { f: 'Q = 0;  ΔU = −W', says: 'No heat in or out: work comes from internal energy.', when: 'insulated or very fast' },
      { f: 'W = n C_V (T_1 − T_2)', says: 'The work from the temperature drop.', when: 'an adiabatic process' },
      { f: 'p V^{γ} = constant;  T V^{γ−1} = constant', says: 'How p, V and T change together with no heat.', when: 'an adiabatic process of an ideal gas' },
    ] },
  ] },
];
