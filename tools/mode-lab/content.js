// Mode Lab: MATH 2250 (differential equations + linear algebra), taught for meaning.
// Unit 1 · Midterm 3: one idea seen through three lenses. Each idea maps to study-guide questions.
// Ladder per idea: Meet · What it means · Lab · Solve it · Try · Write · Use it
window.APP = {
  key: "mode",
  name: "Mode Lab",
  courseTitle: "Mode Lab · MATH 2250",
  tagline: "Your class teaches the steps. This app teaches what they mean: one idea, the mode, seen as a root, an eigenvalue and a pole.",
  lang: "en-US",
  unitWord: "Unit",
  which: true,
  principles: "meaning before mechanism, dual coding (every idea has a picture you can move), worked examples with the meaning of each step, retrieval + interleaving, analogical comparison across fields",
  ladder: [
    ["Meet", "the idea in a few cards, then one check"],
    ["What it means", "a short reading: the picture behind the symbols, and where it shows up in the world"],
    ["Lab", "move the numbers yourself and watch roots, eigenvalues and poles respond"],
    ["Solve it", "a study-guide problem, each step with its meaning"],
    ["Try", "questions about meaning, not arithmetic"],
    ["Write", "explain it in words; Claude checks the math and the reasoning"],
    ["Use it", "spot it in your other classes and your week"]
  ],
  mistakeKinds: ["Meaning", "Setup", "Algebra", "Table or sign", "Notation", "Other"],
  tutorNote: "The learner is in MATH 2250 (ODEs + linear algebra) and can already do the procedures. Their gap is meaning: what a space, an eigenvector, a pole, a transform IS. Explain with pictures in words and real examples (springs, money, reactors). Plain words; define any term you add.",

  writePrompt: function (st, text, P) {
    return "You are a patient, sharp differential equations tutor. The learner can do the procedures; you are checking whether they understand what the math MEANS.\n" +
      "Check the math first (is every claim true?), then the meaning (do they say what the objects are and why the step works?), then clarity. Use plain words; define any term you add. Write math in plain text like e^(2t), s^2 + 9, (1, -2).\n\n" +
      "Task: " + P(st.prompt) + "\n" + (st.focus ? "What a strong answer shows: " + st.focus + "\n" : "") +
      "Their answer (between the markers):\n<<<\n" + text + "\n>>>\n\n" +
      "Return JSON only, with this shape:\n" +
      '{"praise": "one short sentence on what they understood well",\n' +
      ' "fixes": [{"from": "exact snippet from their answer", "to": "the fix", "kind": one of ' + JSON.stringify(this.mistakeKinds) + ', "why": "short reason, max 18 words"}],\n' +
      ' "corrected": "their answer with the errors fixed, same voice",\n' +
      ' "natural": "one sentence: the picture or meaning an engineer would add, or empty",\n' +
      ' "question": "one short follow-up question that pushes their understanding one step further"}\n' +
      "At most 5 fixes, most important first. Fix math and meaning, not style. Use an empty fixes list if it is right.";
  },

  fixItPrompt: function (kind, examples) {
    return "Make 4 short practice items for a MATH 2250 student (ODEs, eigenvalues, Laplace transforms).\n" +
      "Each item is a one- or two-sentence claim or mini-solution that contains exactly ONE mistake of this kind: " + kind + ".\n" +
      "Model them on these real mistakes:\n" +
      examples.map(function (e) { return "- " + e.from + " → " + e.to; }).join("\n") + "\n" +
      "Write math in plain text like e^(2t), s^2 + 9.\n" +
      'Return JSON only: {"items": [{"wrong": "claim with the mistake", "right": "corrected claim", "why": "max 12 words"}]}';
  },

  drawIcon: function () {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#2b3a8c"; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(40, 128); g.lineTo(216, 128); g.moveTo(150, 40); g.lineTo(150, 216); g.stroke();
    g.strokeStyle = "#ffb547"; g.lineWidth = 14; g.lineCap = "round";
    [[96, 84], [96, 172]].forEach(function (p) {
      g.beginPath(); g.moveTo(p[0] - 18, p[1] - 18); g.lineTo(p[0] + 18, p[1] + 18);
      g.moveTo(p[0] + 18, p[1] - 18); g.lineTo(p[0] - 18, p[1] + 18); g.stroke();
    });
    return c.toDataURL("image/png");
  },

  units: [
    { id: "u1", title: "Midterm 3: one idea, three lenses", status: "open", blurb: "Systems, eigenvalues, Laplace transforms, resonance and convolution. Every question on the guide is about the same thing: the modes a system is made of." },
    { id: "u2", title: "Spaces (the thread under everything)", status: "soon", blurb: "Vectors, functions as vectors, bases and operators: what a \"space\" really is." }
  ],

  ideas: [
    // ---------------------------------------------------------------- 1
    {
      id: "d1", unit: "u1", title: "Modes: shapes that keep their shape", subtitle: "Eigenvectors, and why x = e^(λt)v solves x′ = Ax · guide Q1, Q2",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "Shake a guitar string any way you like and the sound you hear is still made of a few clean tones that each keep their own shape and just grow or fade. Why would a messy system break into clean pieces like that?",
          intro: "Last time: e<sup>λt</sup> is the one function whose rate is <b>proportional to itself</b> (rate = λ × amount). A <b>mode</b> is the same trick for a whole system of variables at once.",
          cards: [
            { h: "One variable", t: "y′ = λy. The rate is the amount times λ. Solution: y = C·e<sup>λt</sup>. The shape never changes; it only grows (λ > 0) or fades (λ < 0).", ex: "Money at interest, a cooling cup, a decaying drug dose." },
            { h: "Many variables", t: "x′ = Ax. Now each rate depends on <i>all</i> the amounts. In general the mix of x, y, z keeps changing as they push on each other.", ex: "Three tanks feeding each other; prey and predators." },
            { h: "A mode", t: "Some special directions v don't get mixed: A just <b>stretches</b> them, Av = λv. Start the system along v and it stays along v, growing like e<sup>λt</sup>.", ex: "v is an <b>eigenvector</b>; λ is its <b>eigenvalue</b> (German <i>eigen</i>: own)." },
            { h: "Superposition", t: "Because the system is <b>linear</b>, any start can be split into modes, each runs on its own, and you add them back: x = c₁e<sup>λ₁t</sup>v₁ + c₂e<sup>λ₂t</sup>v₂.", ex: "That's the guitar: any pluck = a sum of clean tones." }
          ],
          connection: "<b>Cognitive Psychology</b>: a mode is a <i>chunk</i> for a system. Instead of tracking 3 tangled variables, you track 2 or 3 independent modes (Cognition Lab, idea 2).",
          check: { q: "For x = e<sup>3t</sup>v to solve x′ = Ax, what has to be true about v?", options: ["v must be a unit vector", "Av = 3v: A only stretches v, by 3", "A must be diagonal"], answer: 1,
            hint: "Differentiate the left side and compute the right side. What must match?",
            why: "x′ = 3e<sup>3t</sup>v and Ax = e<sup>3t</sup>Av. They're equal for all t only if Av = 3v." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration: the picture behind the symbols",
          title: "A machine that turns arrows, and the arrows it can't turn",
          paras: [
            "A 2×2 matrix A is a machine: feed it an arrow v, it hands back a new arrow Av. Most arrows come out <b>turned</b> and stretched. That turning is the mixing: in x′ = Ax, the rate vector Ax points somewhere other than x, so the state swings around as it moves.",
            "An [[eigenvector|a nonzero arrow that A only stretches or flips, never turns]] is an arrow the machine can't turn. Av lands on the same line as v, just scaled by λ. If λ is negative, it flips and shrinks; if λ is 2, it doubles. That number λ is the arrow's [[eigenvalue|how much A stretches its eigenvector]].",
            "Now put it into motion. If the state x sits on an eigenvector's line, its rate Ax = λx points along the same line. So x slides straight along the line and never leaves it, growing or shrinking like e<sup>λt</sup>. That's why the guide's Question 1 can be checked by plain substitution: differentiate e<sup>λt</sup>v, multiply A by v, and see whether you get the same arrow.",
            "How do you find them? Av = λv means (A − λI)v = 0 has a <b>nonzero</b> solution. A matrix can only send a nonzero arrow to zero if it squashes the plane flat, and squashing flat means its area-scaling factor, the [[determinant|how much a matrix scales areas; 0 means it squashes the plane onto a line]], is zero. So det(A − λI) = 0. That's where the characteristic equation comes from: it is the question <i>for which stretch factors does some arrow survive unturned?</i>",
            "Engineers lean on this constantly. A building's sway, a molecule's vibration (Organic Chemistry: an IR spectrum is literally a list of a molecule's vibration modes), Google's original PageRank (the importance of every web page is one eigenvector of the link matrix): each is \"find the directions the system can't mix.\""
          ],
          connection: "<b>Organic Chemistry</b>: each IR peak is one vibration mode of the molecule, an eigenvector of its spring network. <b>Physics</b>: normal modes of coupled springs."
        },
        { type: "lab", label: "Lab", principle: "Dual coding: see the stretch", lab: "eigen",
          intro: "Turn the arrow <b>v</b> and watch where the matrix sends it (<b>Av</b>). Find the two angles where Av lands on v's line. Those are the eigenvectors. The matrix is from guide Q2, Practice A.",
          after: "<b>Coding</b>: the check \"is Av on v's line?\" is one line of code: the cross product v₁(Av)₂ − v₂(Av)₁ is zero (Code Lab idea 2: a boolean check)." },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q1 (Practice A).</b> x′ = 4x − y, y′ = 2x + 2y − z, z′ = y + z. Is x(t) = e<sup>2t</sup>(1, 2, 2) a solution? Is e<sup>3t</sup>(1, 1, 0)?",
          steps: [
            "<b>Write A.</b> Each row is one rate: A = [[4, −1, 0], [2, 2, −1], [0, 1, 1]]. <i>Meaning: row 1 says how x's rate depends on x, y, z.</i>",
            "<b>Left side.</b> x′ = 2e<sup>2t</sup>(1, 2, 2) = e<sup>2t</sup>(2, 4, 4). <i>Meaning: the rate of a mode is λ times the mode.</i>",
            "<b>Right side.</b> A(1, 2, 2) = (4 − 2 + 0, 2 + 4 − 2, 0 + 2 + 2) = (2, 4, 4), so Ax = e<sup>2t</sup>(2, 4, 4).",
            "<b>Compare.</b> They match for every t, so it's a solution. And A(1, 2, 2) = 2·(1, 2, 2): <i>(1, 2, 2) is an eigenvector with λ = 2. The exponent and the stretch must agree.</i>",
            "<b>Second candidate.</b> A(1, 1, 0) = (3, 4, 1). That's not a multiple of (1, 1, 0), so A <i>turns</i> this arrow. No λ works: it's not a solution, whatever the exponent."
          ],
          answer: "Yes for e^(2t)(1, 2, 2); no for e^(3t)(1, 1, 0).",
          why: "Substitution is secretly asking one question: does A only stretch v, and by exactly the number in the exponent?" },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Suppose a matrix A gives A(1, 1, 0) = (3, 3, 0). Without more work, what's a solution of x′ = Ax built from it?", options: ["e^(t)(1, 1, 0)", "e^(3t)(1, 1, 0)", "3e^(t)(1, 1, 0)"], answer: 1,
            why: "A stretches (1, 1, 0) by 3, so it's an eigenvector with λ = 3, and the mode is e^(3t)(1, 1, 0)." },
          { q: "Why must det(A − λI) be 0 to find an eigenvalue?", options: ["So that (A − λI)v = 0 can have a nonzero solution v", "Because determinants are always 0 for eigenvalues of any matrix", "So that A can be inverted"], answer: 0,
            why: "A matrix sends a nonzero arrow to zero only if it squashes space flat, which is what det = 0 means." },
          { q: "A system has eigenvalues −2 and −3. What happens to every solution as t grows, and which mode lasts longer?", options: ["They blow up; the −3 mode dominates", "They fade to zero; the −2 mode lingers longer", "They oscillate forever"], answer: 1,
            why: "Both exponents are negative, so both modes decay. e^(−2t) decays more slowly than e^(−3t), so it dominates late." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain to a classmate, in words and without computing anything, why checking whether e^(λt)v solves x′ = Ax is really checking whether v is an eigenvector with eigenvalue λ.",
          focus: "x′ = λe^(λt)v; Ax = e^(λt)Av; equal for all t only if Av = λv; meaning: A only stretches v (doesn't turn it), so the state slides along v's line",
          help: ["What do you get when you differentiate e^(λt)v?", "What does A do to an eigenvector, in picture terms?"],
          min: 50,
          placeholder: "When you plug in e^(λt)v…",
          model: "Differentiating e^(λt)v gives λe^(λt)v, while multiplying by A gives e^(λt)Av. The exponential part is the same on both sides, so they match only if Av = λv. That's exactly the definition of an eigenvector: A doesn't turn v, it only stretches it by λ. In picture terms, if the state starts on v's line, its rate also points along that line, so it slides straight along it, growing or shrinking like e^(λt).",
          selfCheck: ["Did you compute both sides in words?", "Did you say what 'eigenvector' means as a picture?", "Did you connect λ in the exponent to the stretch factor?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "Look for modes outside math class.",
          tasks: [
            "In your Organic Chemistry or Physics notes, find one thing that vibrates or oscillates. Write which pieces move together in one mode.",
            "Work guide Q2 Practice B by hand. Before computing, predict: will the eigenvectors look like (1, λ)? Then check why (hint: x′ = y).",
            "Explain superposition to someone using a chord on a guitar or piano."
          ],
          noteLabel: "What did you find? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 2
    {
      id: "d2", unit: "u1", title: "One equation, two costumes", subtitle: "The companion matrix: why roots are eigenvalues · guide Q3, Q6",
      steps: [
        { type: "cards", label: "Meet", principle: "Analogical comparison",
          hookTag: "+ SAME NUMBERS",
          hook: "Solve r² − 7r + 12 = 0 and you get 3 and 4. Find the eigenvalues of the matrix [[0, 1], [−12, 7]] and you get… 3 and 4. Coincidence? It's the same equation wearing a different costume.",
          intro: "A second-order equation y″ + by′ + cy = 0 can be rewritten as a first-order <b>system</b> by tracking two things at once: where you are, y, and how fast you're moving, y′.",
          cards: [
            { h: "The state", t: "x = (y, y′). Position and velocity together are the <b>state</b>: knowing both now tells you the whole future.", ex: "A spring: stretch and speed. A car: where it is and how fast." },
            { h: "Two rates", t: "The rate of y is y′ (that's just definition). The rate of y′ is y″ = −cy − by′ (that's the physics).", ex: "Row 1 = bookkeeping; row 2 = the law." },
            { h: "The companion matrix", t: "x′ = Ax with A = [[0, 1], [−c, −b]]. Its characteristic equation, det(A − λI) = λ² + bλ + c, is the same polynomial as r² + br + c.", ex: "So roots = eigenvalues, always." },
            { h: "Eigenvectors are (1, λ)", t: "A mode y = e<sup>λt</sup> has y′ = λe<sup>λt</sup>, so its state points along (1, λ): the speed is always λ times the position.", ex: "Guide Q2: eigenvectors (1, −2) and (1, −3)." }
          ],
          connection: "<b>Coding</b>: Euler's method in Code Lab idea 4 steps a <i>state</i> forward. Simulating a spring means updating position and velocity together, which is this system.",
          check: { q: "For y″ − 9y′ + 20y = 0, what is the companion matrix?", options: ["[[0, 1], [−20, 9]]", "[[0, 1], [20, −9]]", "[[1, 0], [9, −20]]"], answer: 0,
            hint: "Solve for y″ first: y″ = ? Then row 2 is the coefficients of y and y′.",
            why: "y″ = −20y + 9y′, so row 2 is (−20, 9). Row 1 is always (0, 1) because (y)′ = y′." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration",
          title: "Why every physics law is secretly first-order",
          paras: [
            "Newton's law is second-order: force sets acceleration, y″. But a computer, or a matrix, prefers first-order rules: <i>given the state now, what's its rate?</i> The trick is to enlarge the state. Instead of tracking position alone, track position and velocity. Then every rule is first-order: position changes at the rate velocity says, and velocity changes at the rate force says.",
            "That's all the [[companion matrix|the matrix that rewrites y″ + by′ + cy = 0 as x′ = Ax with x = (y, y′)]] is. Its top row, (0, 1), is pure bookkeeping: \"the rate of y is y′.\" Its bottom row carries the physics: \"the rate of y′ is −c·y − b·y′\", a spring pulling back (c) and friction slowing (b).",
            "Now the payoff. The characteristic equation r² + br + c = 0 you learned as a recipe (\"guess e<sup>rt</sup>, plug in\") is the eigenvalue equation of this matrix. Both ask the same question: <i>which growth rates can a pure mode have?</i> So the two methods in your class aren't two topics. They're one idea in two notations, which is why the guide asks Q3 right after Q2.",
            "This is how every simulator works, from flight software to the [[state-space|describing a system by a state vector and x′ = Ax (+ inputs)]] models in chemical process control. A distillation column with 40 trays is just a very big x′ = Ax: 40 compositions, each with a rate, and its eigenvalues tell the plant engineer how fast it settles after a disturbance."
          ],
          connection: "<b>Material and Energy Balances</b>: accumulation = in − out is a first-order rate rule for each tank. Several connected tanks make an x′ = Ax system. <b>Logic</b>: two notations, one meaning: like two sentences with the same truth table."
        },
        { type: "lab", label: "Lab", principle: "Dual coding: three lenses at once", lab: "poles",
          intro: "Set b and c in y″ + by′ + cy = 0. The lab shows the <b>roots</b>, the <b>companion matrix</b> and its <b>eigenvalues</b>, the <b>poles</b> on the s-plane, and the motion y(t). Try: make both roots negative, then make them complex, then put them on the vertical axis.",
          after: "<b>Physics</b>: b is friction (damping), c is spring stiffness over mass. Complex roots mean it wiggles; the real part says whether the wiggle fades." },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q6 (Practice A).</b> y″ − 5y′ + 6y = 0, y(0) = 2, y′(0) = 1.",
          steps: [
            "<b>Which growth rates can a mode have?</b> r² − 5r + 6 = 0 → (r − 2)(r − 3) = 0 → r = 2, 3. <i>Meaning: eigenvalues of [[0, 1], [−6, 5]].</i>",
            "<b>Every solution is a mix of the two modes.</b> y = c₁e<sup>2t</sup> + c₂e<sup>3t</sup>. <i>Meaning: superposition; the solution space is 2-dimensional, so 2 modes span it.</i>",
            "<b>Use the starting state.</b> y(0) = c₁ + c₂ = 2. y′(0) = 2c₁ + 3c₂ = 1. <i>Meaning: two numbers in the state (y, y′) fix the two amounts of each mode.</i>",
            "<b>Solve.</b> From the first, c₁ = 2 − c₂. Then 4 − 2c₂ + 3c₂ = 1 → c₂ = −3, c₁ = 5.",
            "<b>Check.</b> y(0) = 5 − 3 = 2 ✓, y′(0) = 10 − 9 = 1 ✓."
          ],
          answer: "y(t) = 5e^(2t) − 3e^(3t)",
          why: "The roots say <i>which</i> modes exist; the initial conditions say <i>how much</i> of each. Here the e^(3t) mode eventually wins (it grows faster), so y heads to −∞." },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why is the top row of every companion matrix (0, 1)?", options: ["Because the rate of y is y′, by definition", "Because the system has no damping", "It's a convention that could be changed"], answer: 0,
            why: "Row 1 says y′ = 0·y + 1·y′: pure bookkeeping, true for any equation." },
          { q: "y″ + 6y′ + 8y = 0 has roots −2 and −4. What are the eigenvectors of its companion matrix?", options: ["(1, 2) and (1, 4)", "(1, −2) and (1, −4)", "(−2, 1) and (−4, 1)"], answer: 1,
            why: "A mode e^(λt) has state (y, y′) = e^(λt)(1, λ), so the eigenvectors are (1, λ)." },
          { q: "You need y(t) and the problem gives y(0) and y′(0). Why exactly two conditions?", options: ["Because the solution space is 2-dimensional: two mode amounts to fix", "Because there are two derivatives in the problem", "Because one condition is for checking"], answer: 0,
            why: "A second-order linear ODE has a 2-dimensional solution space, so two numbers (the state at t = 0) pin down one solution." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Your class teaches \"guess e^(rt)\" for y″ + by′ + cy = 0 and \"det(A − λI) = 0\" for systems as if they were different topics. Explain why they're the same idea.",
          focus: "state x = (y, y′); companion matrix [[0, 1], [−c, −b]]; its characteristic polynomial equals r^2 + br + c; both find growth rates of pure modes; eigenvectors (1, λ)",
          help: ["What is the state vector, and what's the companion matrix?", "What question do both equations answer?"],
          min: 50,
          placeholder: "If you track y and y′ together…",
          model: "If you track the state x = (y, y′), the equation becomes x′ = Ax with A = [[0, 1], [−c, −b]]. Computing det(A − λI) gives λ² + bλ + c, the same polynomial as r² + br + c. Both ask which growth rates a pure mode e^(λt) can have, so roots and eigenvalues are the same numbers. Each mode's eigenvector is (1, λ), because its speed is λ times its position.",
          selfCheck: ["Did you name the state?", "Did you show the polynomials are the same?", "Did you say what question both answer?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "Make the costume change automatic.",
          tasks: [
            "For each of guide Q3 A, B, C, write the companion matrix and its eigenvalues in under a minute, without solving anything new: the roots are the eigenvalues.",
            "In Material and Energy Balances, sketch two tanks where tank 1 drains into tank 2. Write the two rate equations as x′ = Ax.",
            "Explain \"state\" with something from your week: what two numbers would tell you the whole future of a ball you just threw?"
          ],
          noteLabel: "Notes (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 3
    {
      id: "d3", unit: "u1", title: "The Laplace integral is a price tag", subtitle: "Transforms from the definition, and why Re(s) > 0 · guide Q4",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ MONEY",
          hook: "Someone offers you $3 a year, forever. What is that worth today if money earns interest at rate s? Finance says $3/s. The Laplace table says L{3} = 3/s. That's not a coincidence either.",
          intro: "The defining integral L{f} = ∫₀^∞ e<sup>−st</sup> f(t) dt is a <b>present value</b>: add up f over all time, discounting the future by e<sup>−st</sup>.",
          cards: [
            { h: "The discount", t: "e<sup>−st</sup> is how much a payment at time t is worth today. At t = 0 it's 1; later payments count less.", ex: "s plays the role of an interest rate." },
            { h: "L{3} = 3/s", t: "A steady stream of 3 forever, discounted at rate s, is worth 3/s.", ex: "Finance: a perpetuity C pays C/r." },
            { h: "Why s > 0", t: "If s ≤ 0 there's no discount, so forever-payments add up to infinity. The integral only converges when Re(s) > 0.", ex: "That's the \"condition on Re(s)\" the guide asks for." },
            { h: "L{e<sup>at</sup>} = 1/(s − a)", t: "Payments that grow at rate a are worth something only if s beats a: s > a. The pole at s = a is where the price becomes infinite.", ex: "Finance: a growing perpetuity, C/(r − g)." }
          ],
          connection: "<b>Financial Literacy</b>: this is the present-value idea behind loans and investments, with continuous compounding.",
          check: { q: "Why does ∫₀^∞ 5e<sup>−st</sup> dt diverge when s = −1?", options: ["Because e^(−st) = e^(t) grows, so later 'payments' count more and the sum is infinite", "Because 5 is too large", "It doesn't diverge; it equals −5"], answer: 0,
            hint: "With s = −1, what is e<sup>−st</sup> as t grows?",
            why: "s = −1 makes the 'discount' e^(t), which grows. Adding up a growing amount forever gives infinity." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration",
          title: "A detector for growth rates",
          paras: [
            "Last time you saw that F(s) is a recipe: it says how much of each growth rate e<sup>st</sup> is in f. The defining integral is how that recipe is measured. Multiply f by e<sup>−st</sup> and add it up over all time. If f grows like e<sup>at</sup>, the product is e<sup>(a−s)t</sup>: it fades if s > a and explodes if s < a. So the integral is a <b>probe</b>: it only gives a finite number when your test rate s outruns the function's growth.",
            "That's the meaning of the [[region of convergence|the values of s for which the defining integral is finite]]. For a constant, a = 0, so you need Re(s) > 0. For e<sup>2t</sup>, you need Re(s) > 2. The guide asks you to state this condition because the transform doesn't exist without it: F(s) is a statement about <i>those</i> s values.",
            "Doing L{3} from the definition is three moves: write the integral up to a finite T, integrate (∫ 3e<sup>−st</sup> dt = −(3/s)e<sup>−st</sup>), then let T → ∞. The term −(3/s)e<sup>−sT</sup> goes to 0 only when Re(s) > 0, leaving 3/s. The [[improper integral|an integral to infinity, defined as a limit of integrals to T]] is the limit; the condition is what makes the limit exist.",
            "L{2t} = 2/s² takes integration by parts, but the money picture predicts it: payments that keep growing in a straight line are worth more than a flat stream, and the extra 1/s factor says how much. Economists compute exactly these integrals for bonds and pensions; engineers do it for signals. Laplace himself used an early version in the 1780s for probability theory, long before circuits existed."
          ],
          connection: "<b>Financial Literacy</b>: present value, perpetuities and C/(r − g) growth models. <b>Material and Energy Balances</b>: a tank that drains in proportion to its level is the e^(−kt) inside these integrals."
        },
        { type: "lab", label: "Lab", principle: "Dual coding: watch the area add up", lab: "integral",
          intro: "Pick f(t) and the rate s. The curve is the discounted stream e<sup>−st</sup>f(t); the shaded area is the integral up to T. Push T to the right: does the area settle (converge) or keep growing? Try s = 0.5, then s = 0, then s = −0.3.",
          after: "<b>Coding</b>: the area is computed by a loop that adds thin slices, the same idea as Euler's method, but for areas (Code Lab idea 4)." },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q4 (Practice A).</b> Use the definition to find L{3}, with the limit and the condition on Re(s). Then find L{2t}.",
          steps: [
            "<b>Write it as a limit.</b> L{3} = lim<sub>T→∞</sub> ∫₀<sup>T</sup> 3e<sup>−st</sup> dt. <i>Meaning: \"forever\" is the limit of longer and longer sums.</i>",
            "<b>Integrate.</b> ∫₀<sup>T</sup> 3e<sup>−st</sup> dt = [−(3/s)e<sup>−st</sup>]₀<sup>T</sup> = (3/s)(1 − e<sup>−sT</sup>).",
            "<b>Take the limit.</b> If Re(s) > 0, e<sup>−sT</sup> → 0, so L{3} = 3/s. If Re(s) ≤ 0, it doesn't go to 0 and the integral diverges. <i>Meaning: the discount must win.</i>",
            "<b>L{2t} by parts.</b> u = 2t, dv = e<sup>−st</sup>dt: ∫₀^∞ 2te<sup>−st</sup> dt = [−(2t/s)e<sup>−st</sup>]₀^∞ + (2/s)∫₀^∞ e<sup>−st</sup> dt = 0 + (2/s)(1/s).",
            "<b>Result.</b> L{2t} = 2/s², for Re(s) > 0. <i>The boundary term is 0 because e<sup>−st</sup> shrinks faster than t grows.</i>"
          ],
          answer: "L{3} = 3/s and L{2t} = 2/s², both for Re(s) > 0.",
          why: "The condition isn't decoration: it's the set of discount rates where the 'present value' is finite." },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "For which s does L{e^(4t)} exist?", options: ["Re(s) > 0", "Re(s) > 4", "All s except 4"], answer: 1,
            why: "e^(−st)e^(4t) = e^((4−s)t) fades only if Re(s) > 4." },
          { q: "In the money picture, what does the pole at s = 4 in 1/(s − 4) mean?", options: ["The discount rate equals the growth rate, so the stream's value becomes infinite", "The function is zero at t = 4", "The payments stop at t = 4"], answer: 0,
            why: "When s approaches the growth rate, the discounting barely beats the growth and the sum blows up." },
          { q: "When doing L{f} by the definition, why write ∫₀^T and then take T → ∞?", options: ["Because an integral to infinity is defined as that limit", "To make the algebra shorter", "Because the answer depends on T"], answer: 0,
            why: "An improper integral means the limit of finite integrals. Showing the limit is where the Re(s) condition appears." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain what L{3} = 3/s means and why it needs Re(s) > 0, as if to a friend who knows a little about interest rates but no calculus.",
          focus: "e^(−st) as a discount; adding a steady stream of 3 forever; finite only when the discount works (s > 0); 3/s like a perpetuity C/r; diverges otherwise",
          help: ["What does e^(−st) do to payments far in the future?", "What happens if s is 0?"],
          min: 50,
          placeholder: "Imagine getting 3 every year forever…",
          model: "Imagine getting 3 every year forever. If money earns interest at rate s, a payment far in the future is worth less today, by a factor e^(−st). Adding up all the discounted payments gives 3/s, like the perpetuity formula C/r. But if s is 0 or negative, the future isn't discounted, so adding infinitely many payments gives infinity. That's why the transform only exists for Re(s) > 0.",
          selfCheck: ["Did you explain the discount?", "Did you connect 3/s to adding up forever?", "Did you say what goes wrong when s ≤ 0?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "Use the price-tag picture.",
          tasks: [
            "Find L{e^(2t)} from the definition by yourself, and state its condition. Predict the condition before integrating.",
            "In Financial Literacy terms: a $1,000/year payment forever at 5% interest. What's it worth? (C/r.) Which Laplace pair is that?",
            "Work guide Q4 Practice C. Notice what a negative constant (−2) does: anything change in the condition?"
          ],
          noteLabel: "Notes (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 4
    {
      id: "d4", unit: "u1", title: "Reading Y(s): every pole is a mode", subtitle: "Partial fractions and the shift theorem · guide Q5, Q7",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ READ IT",
          hook: "Y(s) = 1/((s + 2)(s + 4)). Before any algebra you can already say: the answer is some e<sup>−2t</sup> plus some e<sup>−4t</sup>, and it fades. The denominator told you. Partial fractions only tell you <i>how much</i> of each.",
          intro: "In the s-world, a function's <b>poles</b> (where its denominator is 0) are its modes. Each pole is one term of y(t).",
          cards: [
            { h: "Real pole at a", t: "1/(s − a) ↔ e<sup>at</sup>. Left of zero fades; right of zero grows.", ex: "Pole at −4 → e<sup>−4t</sup>." },
            { h: "Complex pair a ± bi", t: "1/((s − a)² + b²) ↔ (1/b)e<sup>at</sup>sin(bt). The height b is how fast it wiggles; the real part a is grow or fade.", ex: "Poles at 2 ± 3i → e<sup>2t</sup> sin 3t, a growing wiggle." },
            { h: "The shift theorem", t: "Multiplying by e<sup>at</sup> in time slides every pole right by a in s. That's all F(s − a) means.", ex: "sin 3t has poles at ±3i; e<sup>2t</sup>sin 3t has them at 2 ± 3i." },
            { h: "Partial fractions", t: "Splitting Y(s) into one fraction per pole is splitting y(t) into one term per mode.", ex: "The numerators are the amounts of each mode." }
          ],
          connection: "<b>Cognitive Psychology</b>: this is chunking: you read the denominator as a whole \"shape\" instead of symbol by symbol, the way chess masters see a position.",
          check: { q: "Y(s) = 1/(s² − 4s + 13). Completing the square gives (s − 2)² + 9. What does y(t) do?", options: ["Fades without wiggling", "Wiggles at frequency 3 and grows like e^(2t)", "Wiggles at frequency 2 and fades"], answer: 1,
            hint: "Where are the poles? Real part, then imaginary part.",
            why: "Poles at 2 ± 3i: the imaginary part 3 sets the wiggle, the real part +2 makes it grow. y = (1/3)e^(2t) sin 3t." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration",
          title: "Why completing the square is moving a pole",
          paras: [
            "The guide's Q5 asks you to \"use the first shifting theorem.\" The recipe is: complete the square, then read off a and b. Here's what that recipe <i>does</i>. A quadratic like s² − 4s + 13 has two complex roots, 2 ± 3i. Completing the square, (s − 2)² + 9, is just writing it so you can see them: the center 2 and the height 3.",
            "The [[s-plane|a map of growth rates: left-right is grow or fade, up-down is how fast it wiggles]] makes this a picture. sin 3t lives at ±3i, on the vertical axis: it wiggles forever without growing. Multiplying by e<sup>2t</sup> slides both poles 2 to the right, into the \"grows\" half. That slide is the shift theorem, F(s − a): the formula literally moves the function's landscape right by a.",
            "Partial fractions are the same reading, done exactly. Y = 2/(s + 4) + 1/((s + 2)(s + 4)) has poles at −4 and −2. The algebra splits it as (1/2)/(s + 2) + (3/2)/(s + 4), which means y = ½e<sup>−2t</sup> + (3/2)e<sup>−4t</sup>. The poles came first; the numbers are just the [[residues|the amount of each mode; the numerator over each pole]].",
            "One pole came from the <b>system</b> (−4: the left side, y′ + 4y) and one from the <b>input</b> (−2: the forcing e<sup>−2t</sup>). That split matters in engineering: the system's poles are its personality, the same for any input; the input's poles are whatever you push it with. Control engineers design feedback to move the system's poles left, so disturbances die out fast."
          ],
          connection: "<b>Reaction Engineering</b>: a reactor's concentration after a disturbance is a sum of modes; the slowest pole sets how long it takes to settle. <b>Linguistics</b>: reading poles from a denominator is like reading a word's parts (prefix, root) to get its meaning."
        },
        { type: "lab", label: "Lab", principle: "Dual coding", lab: "poles",
          intro: "Use the s-plane: set b and c so the poles sit at 2 ± 3i (hint: (s − 2)² + 9 = s² − 4s + 13, so b = −4, c = 13). Watch y(t) grow and wiggle. Then slide them left by making b positive.",
          after: "<b>Physics</b>: negative b is \"negative friction\", energy being pumped in. That's how a guitar amp's feedback squeal starts." },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q7 (Practice A).</b> Solve y′ + 4y = e<sup>−2t</sup>, y(0) = 2, with the Laplace transform.",
          steps: [
            "<b>Transform both sides.</b> L{y′} = sY − y(0) = sY − 2. L{e<sup>−2t</sup>} = 1/(s + 2). So sY − 2 + 4Y = 1/(s + 2). <i>Meaning: the derivative became multiplication by s, and the starting value came along.</i>",
            "<b>Solve for Y.</b> (s + 4)Y = 2 + 1/(s + 2) → Y = (2s + 5)/((s + 2)(s + 4)). <i>Meaning: poles at −2 (input) and −4 (system).</i>",
            "<b>Partial fractions.</b> (2s + 5)/((s + 2)(s + 4)) = A/(s + 2) + B/(s + 4). Cover-up: A = (−4 + 5)/(−2 + 4) = 1/2; B = (−8 + 5)/(−4 + 2) = 3/2.",
            "<b>Read each pole as a mode.</b> y(t) = ½e<sup>−2t</sup> + (3/2)e<sup>−4t</sup>.",
            "<b>Check.</b> y(0) = ½ + 3/2 = 2 ✓. y′ + 4y = (−e<sup>−2t</sup> − 6e<sup>−4t</sup>) + (2e<sup>−2t</sup> + 6e<sup>−4t</sup>) = e<sup>−2t</sup> ✓."
          ],
          answer: "y(t) = ½e^(−2t) + (3/2)e^(−4t)",
          why: "Before any algebra the poles told you the shape: two fading exponentials, the −2 one lasting longer. Partial fractions just measured how much of each." },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Y(s) = 3/(s(s + 5)). Without computing, what will y(t) look like for large t?", options: ["It settles to a constant", "It grows like e^(5t)", "It oscillates"], answer: 0,
            why: "Poles at 0 (a constant mode) and −5 (fades). After the e^(−5t) part dies, the constant is left." },
          { q: "In y′ + 4y = e^(−2t), which pole would stay the same if you changed the input to sin t?", options: ["−4, because it comes from the system y′ + 4y", "−2, because it comes from the input", "Neither"], answer: 0,
            why: "The system's pole comes from the left side and doesn't depend on what you push with." },
          { q: "What does F(s − 3) do to the poles of F(s)?", options: ["Slides them 3 to the right", "Slides them 3 to the left", "Multiplies them by 3"], answer: 0,
            why: "If F has a pole at p, F(s − 3) has it where s − 3 = p, at s = p + 3. Right means more growth: the e^(3t) factor." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain why completing the square in 1/(s² + 6s + 25) and using the shift theorem tells you y(t) = (1/4)e^(−3t) sin 4t, using the idea of poles and the s-plane.",
          focus: "complete the square: (s + 3)^2 + 16; poles at −3 ± 4i; imaginary part 4 = wiggle frequency; real part −3 = fade; shift theorem: e^(−3t) slides the poles of sin 4t (at ±4i) left by 3; 1/4 from b",
          help: ["Where are the poles?", "Where are the poles of plain sin 4t, and how did they move?"],
          min: 50,
          placeholder: "Completing the square gives…",
          model: "Completing the square gives (s + 3)² + 16, so the poles are at −3 ± 4i. On the s-plane, the height 4 means it wiggles at frequency 4, and the real part −3 means it fades like e^(−3t). Plain sin 4t has poles at ±4i, and 4/(s² + 16) is its transform; multiplying by e^(−3t) slides both poles 3 to the left, which is the shift theorem. Since our numerator is 1, not 4, we get (1/4)e^(−3t) sin 4t.",
          selfCheck: ["Did you find the poles?", "Did you explain real part vs imaginary part?", "Did you explain where the 1/4 comes from?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "Train reading before solving.",
          tasks: [
            "For each guide Q5 item, write ONLY the poles and the shape (fade/grow, wiggle/no wiggle) first. Then solve and compare.",
            "In guide Q7 B and C, circle the system pole and the input pole before transforming anything.",
            "Find one thing in your week that 'settles after a disturbance' (a cup cooling, traffic after a light). Which pole would be the slow one?"
          ],
          noteLabel: "Notes (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 5
    {
      id: "d5", unit: "u1", title: "Resonance: pushing at the natural rhythm", subtitle: "Double poles and the t·sin(ωt) that keeps growing · guide Q8",
      steps: [
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "A spring with no friction, y″ + 9y = 0, naturally swings at frequency 3. Now you push it with cos(3t), exactly in rhythm, starting from rest. What happens over time?",
          options: ["It swings at a steady, bigger size", "The swings grow without limit, roughly in proportion to t", "It swings at a different frequency"],
          answer: 1,
          hint: "Think of pushing a kid on a swing at exactly the right moment, every time, with no friction to take energy away.",
          why: "Each push adds energy in step with the motion and nothing removes it, so the size grows steadily: y = (t/6) sin 3t."
        },
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ BRIDGES",
          hook: "On its opening day in June 2000, London's Millennium Bridge began swaying sideways under the crowd. It closed two days later and needed about two years and £5 million of dampers. The bridge, the walkers and the math of this idea are the same story.",
          intro: "Every system has <b>natural modes</b> (its own poles). Push it at one of them and the input's poles land <b>on top of</b> the system's poles.",
          cards: [
            { h: "Two poles, one place", t: "y″ + 9y has poles at ±3i. The input cos 3t, s/(s² + 9), also has poles at ±3i. Multiply: Y = s/(s² + 9)², a <b>double pole</b>.", ex: "Q8 is entirely about this collision." },
            { h: "Double pole → t × mode", t: "A pole repeated twice means the mode gets multiplied by t: 1/(s − a)² ↔ te<sup>at</sup>. So sin 3t becomes t sin 3t.", ex: "The table pair: L{t sin bt} = 2bs/(s² + b²)²." },
            { h: "Why t", t: "Each cycle the push adds the same amount of swing, and nothing takes it away. Equal additions per cycle = straight-line growth of the size.", ex: "y = (t/6) sin 3t: size t/6." },
            { h: "Real life adds friction", t: "With damping, the poles move left off the axis and the growth stops at a big but finite size. That's why bridges get dampers.", ex: "Move b above 0 in the Lab." }
          ],
          connection: "<b>Physics</b>: natural frequency √(k/m). <b>Organic Chemistry</b>: IR spectroscopy works by resonance: a bond absorbs light whose frequency matches its vibration mode.",
          check: { q: "y″ + 16y = cos(4t). What shape will the answer have?", options: ["(something) · sin 4t, fixed size", "(something) · t sin 4t, growing size", "e^(4t), growing without wiggling"], answer: 1,
            hint: "Where are the system's poles? Where are the input's?",
            why: "Both at ±4i, so a double pole: the answer is t sin 4t / 8, growing." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration: a real debate",
          title: "Tacoma Narrows was not (simple) resonance",
          paras: [
            "Almost every physics textbook once showed the 1940 Tacoma Narrows Bridge twisting itself apart, labeled \"resonance\". In 1991 engineers K. Yusuf Billah and Robert Scanlan published a paper pointing out the problem: the wind that day was steady, about 40 mph, not a rhythmic push at the bridge's natural frequency. Steady wind can't be the cos(ωt) in our equation.",
            "What happened instead was [[flutter|self-excited vibration: the motion itself changes the forces so they feed energy back in]]. As the deck twisted, it changed how the wind hit it, which pushed it to twist more. In our language: the wind made the effective damping <b>negative</b>, which moves the system's poles into the right half of the s-plane. The motion grew like e<sup>at</sup>, from the system's own mode, without any rhythmic input at all.",
            "The Millennium Bridge in 2000 was closer to true resonance, with a twist. Its sideways mode was near walking frequency (about 1 Hz). As it swayed a little, people unconsciously fell into step with it to keep their balance, which pushed it more in rhythm. Engineers call it [[synchronous lateral excitation|crowds falling into step with a swaying bridge, feeding the sway]]. The input wasn't fixed; it locked onto the system.",
            "So the math gives you two different routes to runaway growth, and Q8 is only one of them. <b>Route 1:</b> the input's poles sit on the system's poles (resonance, t·sin growth, Q8). <b>Route 2:</b> the system's own poles cross into the right half-plane (instability, e<sup>at</sup> growth, the Lab with b < 0). Knowing which route you're on decides the fix: change the rhythm, or add damping."
          ],
          connection: "<b>Cognitive Psychology</b>: the Tacoma \"resonance\" story is a textbook schema that survived because it was a good story, like the debates in Cognition Lab. <b>Logic</b>: a famous example isn't proof; check that the conditions (a rhythmic input) were actually there."
        },
        { type: "lab", label: "Lab", principle: "Dual coding", lab: "poles", forcing: true,
          intro: "Set b = 0 and c = 9, then turn on the push cos(ωt). Move ω toward 3 and watch the input's poles (circles) land on the system's poles (crosses). Then add a little damping (b = 0.3).",
          after: "<b>Coding</b>: y(t) here is computed step by step with Runge–Kutta, a better cousin of the Euler loop in Code Lab idea 4. Nothing is drawn from a formula." },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q8 (Practice A).</b> y″ + 9y = cos(3t), y(0) = 0, y′(0) = 0.",
          steps: [
            "<b>Transform.</b> s²Y − s·y(0) − y′(0) + 9Y = s/(s² + 9). With zero starts: (s² + 9)Y = s/(s² + 9).",
            "<b>Solve.</b> Y = s/(s² + 9)². <i>Meaning: system poles (±3i) and input poles (±3i) coincide: a double pole.</i>",
            "<b>Match the table.</b> L{t sin bt} = 2bs/(s² + b²)². With b = 3: 6s/(s² + 9)². Ours is 1/6 of that.",
            "<b>Invert.</b> y(t) = (1/6) t sin 3t.",
            "<b>Read it.</b> A wiggle at the natural frequency whose size, t/6, grows in a straight line. <i>Meaning: resonance, no damping to stop it.</i>"
          ],
          answer: "y(t) = (t/6) sin(3t)",
          why: "The factor t is the fingerprint of a repeated pole. In the s-plane: two poles stacked in one place." },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "y″ + 9y = cos(2t) (pushing off-rhythm). Does the answer still grow without limit?", options: ["No: the input poles (±2i) don't sit on the system poles (±3i), so no t factor", "Yes: any push makes it grow", "Yes, but slower"], answer: 0,
            why: "Without a repeated pole, you get a sum of sin/cos at 2 and 3, bounded. It beats, but doesn't grow forever." },
          { q: "Which change stops the unlimited growth in y″ + 9y = cos 3t?", options: ["Adding damping, y″ + by′ + 9y with b > 0", "Starting from a different y(0)", "Making the push larger"], answer: 0,
            why: "Damping moves the system's poles left, off the input's poles, so there's no double pole; the size levels off." },
          { q: "Tacoma Narrows grew without a rhythmic push. In pole language, what happened?", options: ["The system's own poles moved into the right half-plane (negative damping)", "The input's poles landed on the system's poles", "The poles disappeared"], answer: 0,
            why: "Flutter is self-excited: effective damping turned negative, an instability rather than forced resonance." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain why y″ + 9y = cos(3t) gives a growing answer but y″ + 9y = cos(2t) doesn't. Use poles and the idea of a repeated pole.",
          focus: "system poles ±3i; cos 3t has poles ±3i → Y = s/(s^2+9)^2, double pole → t sin 3t growth; cos 2t has poles ±2i, separate → bounded sum; meaning: pushing in rhythm adds energy each cycle",
          help: ["Where are the poles of the system and of each input?", "What does a repeated pole do to a mode?"],
          min: 50,
          placeholder: "The system's poles are at…",
          model: "The system y″ + 9y has poles at ±3i: it naturally swings at frequency 3. The input cos 3t also has poles at ±3i, so Y = s/(s² + 9)² has a double pole, and a repeated pole multiplies the mode by t: y = (t/6) sin 3t, which grows. Pushing at frequency 2 puts the input's poles at ±2i, separate from the system's, so the answer is a bounded mix of frequencies 2 and 3. Physically, only an in-rhythm push adds energy every cycle.",
          selfCheck: ["Did you locate both sets of poles?", "Did you say what a double pole does?", "Did you give the physical picture?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "Find resonance (and fake resonance).",
          tasks: [
            "Push someone on a swing (or remember doing it). Try pushing slightly off-rhythm. What happens?",
            "In Organic Chemistry, pick one IR peak (for example C=O near 1700 cm⁻¹). Write one sentence connecting it to Q8.",
            "Work guide Q8 B and C. Before starting, write the size factor you expect (t/(2ω))."
          ],
          noteLabel: "Notes (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 6
    {
      id: "d6", unit: "u1", title: "Convolution: the system remembers", subtitle: "Y = F·G, input times system · guide Q9, Q10",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ ECHO",
          hook: "Clap once in a cathedral and record the echo. Now any song played \"in that cathedral\" can be faked on a computer: replace every instant of the song with that echo, delayed and scaled, and add them all. That's convolution, and it's how reverb plugins work.",
          intro: "Every linear system has a <b>signature</b>: how it answers a single sharp kick. Call it g(t). Any input is a string of tiny kicks, so the output is a sum of delayed copies of g.",
          cards: [
            { h: "The transfer function", t: "For y″ + 4y = f with zero starts: (s² + 4)Y = F, so Y = F · 1/(s² + 4). The factor G(s) = 1/(s² + 4) belongs to the <b>system</b>.", ex: "Same G for every input." },
            { h: "Multiply in s, convolve in t", t: "Y = F·G in the s-world means y = f ∗ g in time: y(t) = ∫₀<sup>t</sup> f(τ) g(t − τ) dτ.", ex: "Products of transforms are not products of functions." },
            { h: "Reading the integral", t: "f(τ) is a kick at time τ. g(t − τ) is how much of that kick's effect is left now, t − τ later. Add over all past kicks.", ex: "The system remembers its past inputs." },
            { h: "g is the echo", t: "G = 1/(s² + 4) ↔ g = ½ sin 2t: kick this spring once and it rings at frequency 2 forever.", ex: "The impulse response." }
          ],
          connection: "<b>Reaction Engineering</b>: a reactor's outlet concentration is the inlet convolved with its residence-time distribution E(t): the same integral.",
          check: { q: "y″ + 9y = 4 with zero starts gives Y = (4/s)·(1/(s² + 9)). Which factor is the system?", options: ["1/(s² + 9): it comes from y″ + 9y", "4/s: it comes from the forcing 4", "Both equally"], answer: 0,
            hint: "Which factor would change if the right side changed to sin t?",
            why: "4/s is the image of the input, the constant 4. 1/(s² + 9) comes from the left side and stays for any input." }
        },
        { type: "reading", label: "What it means", principle: "Elaboration",
          title: "A system is its memory of one kick",
          paras: [
            "Here's the boldest claim in your course: to know everything a linear, time-invariant system will ever do, you only need to watch it answer <b>one</b> sharp kick. That answer is the [[impulse response|the output after a single, instant kick, starting from rest]], g(t), and its transform is the transfer function G(s).",
            "Why one kick is enough: any input f can be chopped into thin slices, each a small kick of size f(τ)dτ at time τ. Linearity says the responses add. Time-invariance says a kick at time τ gets the same response, just started later: g(t − τ). Add them up and you get the [[convolution|y(t) = ∫₀^t f(τ)g(t − τ) dτ: every past input, weighted by how much of its effect remains]] integral. Nothing else is needed.",
            "Now Q9 and Q10 make sense as a sentence. For y″ + y = 2: the input is a steady push, f = 2 (image 2/s). The system is a frictionless spring, g = sin t (image 1/(s² + 1)). The output is ∫₀<sup>t</sup> 2 sin(t − τ) dτ = 2(1 − cos t): the spring is shoved to a new center at 2 and swings around it forever, because nothing damps it.",
            "This one integral runs a lot of the world. Audio reverb uses recorded impulse responses of real rooms. Pharmacology predicts blood levels from repeated doses by convolving the dosing schedule with one dose's curve. Image blur is convolution in 2D, and the \"convolutional\" neural networks behind image recognition are stacks of learned convolutions. And chemical engineers characterize real reactors by injecting a pulse of dye and recording E(t), the reactor's impulse response."
          ],
          connection: "<b>Coding</b>: a convolution is a double loop: for each output time, add up input × response over past times. <b>Cognitive Psychology</b>: memory as a fading trace of past events, weighted by how long ago, is a convolution model."
        },
        { type: "worked", label: "Solve it", principle: "Worked example: meaning at every step",
          q: "<b>Guide Q9 (Practice A).</b> y″ + y = 2, y(0) = 0, y′(0) = 0, with the convolution theorem.",
          steps: [
            "<b>Transform.</b> s²Y + Y = 2/s → Y = (2/s) · 1/(s² + 1). <i>Meaning: F = 2/s is the input's image; G = 1/(s² + 1) is the system's.</i>",
            "<b>Back to time.</b> f(t) = 2 (a steady push). g(t) = sin t (how the spring answers one kick).",
            "<b>Set up.</b> y(t) = ∫₀<sup>t</sup> f(τ)g(t − τ) dτ = ∫₀<sup>t</sup> 2 sin(t − τ) dτ. <i>Meaning: every past bit of push, still ringing.</i>",
            "<b>Evaluate.</b> Let u = t − τ, du = −dτ: ∫₀<sup>t</sup> 2 sin(t − τ) dτ = ∫₀<sup>t</sup> 2 sin u du = 2(1 − cos t).",
            "<b>Check.</b> y = 2 − 2cos t: y″ + y = 2cos t + 2 − 2cos t = 2 ✓, y(0) = 0 ✓, y′(0) = 0 ✓."
          ],
          answer: "y(t) = 2(1 − cos t)",
          why: "The spring gets shoved to a new rest point (2) and, with no friction, swings around it forever between 0 and 4." },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "In ∫₀^t f(τ)g(t − τ) dτ, what does g(t − τ) mean?", options: ["How much of the effect of a kick at time τ is still there at time t", "The input at time t − τ", "The derivative of g"], answer: 0,
            why: "g is the response to one kick; t − τ is how long ago the kick was." },
          { q: "If L{f}·L{g} = L{f·g} were true, convolution wouldn't be needed. Is it true?", options: ["No: multiplying transforms corresponds to convolving functions, not multiplying them", "Yes, always", "Only for constants"], answer: 0,
            why: "Products in s correspond to convolutions in t. A common exam trap." },
          { q: "For y″ + 4y = 3 with zero starts, what are f and g?", options: ["f = 3, g = ½ sin 2t", "f = 3/s, g = 1/(s² + 4)", "f = 3, g = sin 2t"], answer: 0,
            why: "Those are the time functions: 3/s ↔ 3, and 1/(s² + 4) ↔ ½ sin 2t (the ½ makes the table match)." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain what y(t) = ∫₀^t 2 sin(t − τ) dτ means physically for y″ + y = 2: what's being added up, and why the answer is 2(1 − cos t).",
          focus: "f = 2 steady push split into kicks f(τ)dτ; g = sin t is the spring's response to one kick; g(t − τ) = remaining effect of the kick at τ; adding all past kicks; result: new center 2, swings between 0 and 4 forever (no damping)",
          help: ["What is g, physically?", "Why t − τ?"],
          min: 50,
          placeholder: "The push of 2 can be thought of as…",
          model: "The steady push of 2 can be thought of as a string of tiny kicks, one at each moment τ. The spring answers a single kick by ringing like sin t, so a kick at time τ is still ringing at time t as sin(t − τ). The integral adds up the ringing from every past kick. The total is 2(1 − cos t): the push shifts the spring's center to 2, and with no friction it swings around that center between 0 and 4 forever.",
          selfCheck: ["Did you explain g as the response to one kick?", "Did you explain t − τ?", "Did you interpret the final answer physically?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer",
          intro: "See convolution around you.",
          tasks: [
            "Clap in a stairwell or bathroom and listen to the echo: that's the room's impulse response, g(t).",
            "Work guide Q10 Practice A yourself, setting up the integral before evaluating. Say out loud what g(t − τ) means.",
            "In Reaction Engineering, look up 'residence time distribution'. Write one sentence on why a dye-pulse test is an impulse response."
          ],
          noteLabel: "Notes (optional)"
        }
      ]
    }
  ],

  sources: [
    { t: "Lebl, Notes on Diffy Qs: Differential Equations for Engineers (open textbook)", u: "https://www.jirka.org/diffyqs/" },
    { t: "Hefferon, Linear Algebra (open textbook)", u: "https://hefferon.net/linearalgebra/" },
    { t: "Strang, Differential Equations and Linear Algebra (2014) and MIT OCW 18.03 / 18.06 lectures", u: "https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/" },
    { t: "Billah & Scanlan, \"Resonance, Tacoma Narrows bridge failure, and undergraduate physics textbooks\", American Journal of Physics 59 (1991)" },
    { t: "Dallard et al., \"The London Millennium Footbridge\", The Structural Engineer 79 (2001)" },
    { t: "Strogatz et al., \"Crowd synchrony on the Millennium Bridge\", Nature 438 (2005)" },
    { t: "Brin & Page, \"The anatomy of a large-scale hypertextual web search engine\" (1998)" },
    { t: "Fogler, Elements of Chemical Reaction Engineering: residence time distributions" },
    { t: "MATH 2250 Midterm 3 study guide (Prof. Bazaes, Fall 2026): question order and practice problems (private, not included)" }
  ]
};
