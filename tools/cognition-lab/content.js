// Cognition Lab: how memory, attention and thinking work, past the intro textbook.
// Unit 1 \u00b7 Memory: five ideas, each built on an original study and a live debate.
// Ladder per idea: Meet \u00b7 Predict \u00b7 The study \u00b7 The debate \u00b7 Try \u00b7 Write \u00b7 Use it
window.APP = {
  key: "cog",
  name: "Cognition Lab",
  courseTitle: "Cognition Lab",
  tagline: "Past PSYCH 1010: the original studies, the fights over them, the brain underneath, and what it all means for how you live, learn and judge evidence.",
  lang: "en-US",
  unitWord: "Unit",
  which: true,
  principles: "pretesting (predict first), elaboration through real studies and debates, retrieval + interleaving, generation, transfer to your own life",
  ladder: [
    ["Meet", "the idea in a few cards, then one check"],
    ["Predict", "guess a study's result before you see it"],
    ["Lab", "in some ideas: be the participant, or run a model yourself"],
    ["The study", "the original experiment, with real numbers"],
    ["The debate", "where researchers disagree, or a finding broke"],
    ["Try", "hard questions about new situations"],
    ["Write", "argue a point; Claude checks your reasoning"],
    ["Use it", "run it on your own life this week"]
  ],
  mistakeKinds: ["Mechanism", "Study design", "Overclaim", "Terms", "Application", "Other"],
  tutorNote: "The learner took intro psychology (PSYCH 1010) and wants depth: original studies, debates, failed replications, and links to brain, AI, law and education. Don't oversimplify; do use plain words.",

  writePrompt: function (st, text, P) {
    return "You are a sharp, encouraging cognitive psychology tutor. The learner has taken intro psychology and wants to be pushed past it.\n" +
      "Check their reasoning first: the mechanism, how well the evidence supports the claim, and whether they overclaim. Then clarity. Use plain words; define any term you add.\n\n" +
      "Task: " + P(st.prompt) + "\n" + (st.focus ? "What a strong answer shows: " + st.focus + "\n" : "") +
      "Their answer (between the markers):\n<<<\n" + text + "\n>>>\n\n" +
      "Return JSON only, with this shape:\n" +
      '{"praise": "one short sentence on what they reasoned well",\n' +
      ' "fixes": [{"from": "exact snippet from their answer", "to": "the fix", "kind": one of ' + JSON.stringify(this.mistakeKinds) + ', "why": "short reason, max 18 words"}],\n' +
      ' "corrected": "their answer with the errors fixed, same voice",\n' +
      ' "natural": "one sentence: what a researcher in the field would add, or empty",\n' +
      ' "question": "one short follow-up question that pushes their thinking one step further"}\n' +
      "At most 5 fixes, most important first. Fix reasoning and accuracy, not style. Use an empty fixes list if the reasoning is sound.";
  },

  fixItPrompt: function (kind, examples) {
    return "Make 4 short practice items for a cognitive psychology learner past the intro level.\n" +
      "Each item is a one- or two-sentence claim about memory research that contains exactly ONE mistake of this kind: " + kind + ".\n" +
      "Model them on these real mistakes:\n" +
      examples.map(function (e) { return "- " + e.from + " \u2192 " + e.to; }).join("\n") + "\n" +
      "Use real studies where you can (Craik & Tulving, Roediger & Karpicke, Loftus & Palmer, Jaeggi, Ebbinghaus).\n" +
      'Return JSON only: {"items": [{"wrong": "claim with the mistake", "right": "corrected claim", "why": "max 12 words"}]}';
  },

  drawIcon: function () {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#1d6b66"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#ffffff";
    g.fillRect(78, 120, 100, 16);
    g.fillRect(120, 78, 16, 100);
    g.fillStyle = "#f0b257"; g.beginPath(); g.arc(196, 60, 16, 0, Math.PI * 2); g.fill();
    return c.toDataURL("image/png");
  },

  units: [
    { id: "u1", title: "Memory", status: "open", blurb: "How things get in, why most of it doesn't stay, how testing yourself changes what stays, and why the past you remember is partly built today." },
    { id: "u2", title: "Attention", status: "open", blurb: "The spotlight, the cost of switching, mind-wandering, and the fight over \"ego depletion\"." },
    { id: "u3", title: "Perception", status: "soon", blurb: "The brain as a prediction machine: illusions, blindsight, and what AI vision gets wrong." },
    { id: "u4", title: "Thinking", status: "soon", blurb: "Heuristics, biases, and which famous findings survived the replication crisis." },
    { id: "u5", title: "Language in the mind", status: "open", blurb: "Words on the tip of your tongue, what your eyes do when you read, garden-path sentences, the bilingual brain, and whether language shapes thought." }
  ],

  ideas: [
    // ---------------------------------------------------------------- 1
    {
      id: "m1", unit: "u1", title: "What you do decides what stays", subtitle: "Levels of processing, and why \"trying to remember\" barely helps",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "You've handled thousands of pennies. In a 1979 study (Nickerson & Adams), most people still couldn't pick the real one out of 15 drawings. Seeing something thousands of times didn't put it in memory. So what does?",
          intro: "Memory isn't a recording of what passes in front of you. It's a <b>by-product of what your mind did</b> with it.",
          cards: [
            { h: "Encode \u00b7 store \u00b7 retrieve", t: "Every memory has to get in, be kept, and come back. Each step can fail on its own. (You met this in the Learn folder, Chapter 7.)", ex: "Tip of the tongue: stored, not retrieved." },
            { h: "Depth beats repetition", t: "Thinking about <b>meaning</b> encodes far better than noticing looks or sounds, even with the same time and the same number of exposures.", ex: "\"Is it a kind of animal?\" beats \"Is it in capitals?\"" },
            { h: "Intent barely matters", t: "People told to <i>remember</i> a list do little better than people who just thought hard about its meaning, without knowing a test was coming.", ex: "Hyde & Jenkins (1969, 1973)" },
            { h: "The brain side", t: "The <b>hippocampus</b> binds a new experience together. Without it, new facts don't stick, but new <i>skills</i> still can.", ex: "Patient H.M. improved at mirror-drawing each day, yet never remembered practicing." }
          ],
          connection: "<b>Linguistics</b>: \"processing meaning\" means building the sentence's structure and what it refers to, not just hearing its sounds (<i>Grammar Lab, idea 2</i>).",
          check: { q: "Two students each see a word list for the same time. A counts the vowels in each word. B decides if each word fits the sentence \"I ate a ___.\" Neither expects a test. Who remembers more?", options: ["A: counting takes careful attention", "B: the fit question forces meaning", "Neither: nobody expected a test"], answer: 1,
            hint: "Which task makes you think about what the word <i>is</i>, not what it looks like?",
            why: "B processed meaning. Intent to learn wasn't needed: the kind of processing did the work. A paid close attention, but to the surface." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Craik & Tulving, 1975.</b> People saw words and answered one quick question about each: <i>Is it in capital letters?</i> (looks), <i>Does it rhyme with \"weight\"?</i> (sound), or <i>Does it fit \"He met a ___ in the street\"?</i> (meaning). Then came a surprise recognition test. How big was the gap between the looks and meaning questions?",
          options: ["Small: a few percentage points", "Large: recognition went from under 1 in 5 to most words", "Reversed: looks won, because capitals are vivid"],
          answer: 1,
          hint: "A wrong guess here still helps. Researchers find that guessing first makes the real answer stick better: that's the <b>pretesting effect</b>.",
          why: "The gap was huge: roughly <span class=\"stat\">~15\u201320%</span> recognized after the capitals question, about half after rhyme, and around <span class=\"stat\">80%</span> after the meaning question. Same words, same seconds."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "The 1975 experiments behind \"levels of processing\"",
          paras: [
            "In 1972 Fergus Craik and Robert Lockhart, at the University of Toronto, proposed a radical idea: there's no special \"memory step.\" Memory is simply the [[trace|what remains in the brain after an experience]] left behind by whatever processing you did. Shallow processing (how it looks) leaves a weak trace; deep processing (what it means) leaves a strong one.",
            "In 1975 Craik and Endel Tulving tested it. Over ten experiments, people answered quick yes/no questions about words. The trick was the [[orienting question|a task that steers what you notice about an item]]: it controlled <i>how</i> each word was processed, while the time and the words stayed the same. Then came a test nobody had been warned about.",
            "Meaning won by a landslide: roughly four times as many words recognized after meaning questions as after the capitals question. Two details make the study sharper. First, \"yes\" words (<i>does \"tiger\" fit \"a ___ is a large cat\"? yes</i>) were remembered better than \"no\" words, because a fitting word becomes part of a richer picture. Second, deep questions took a little longer, so they checked: a slow, hard shallow task still lost to a quick meaning task. Time wasn't the cause.",
            "This is why <i>rereading</i> feels productive but isn't. Your eyes process the page again, but if your mind doesn't ask <i>why is this true? what does it connect to?</i>, you're running the capitals question on your textbook."
          ],
          connection: "<b>Logic</b>: asking <i>why</i> a conclusion follows (<i>Logic \u203a Chapter 3</i>) is deep processing. Memorizing the symbols is shallow. <b>AI</b>: search engines that match by meaning (embeddings) instead of exact spelling are the machine version of the same idea."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Is \"deeper\" even a real thing?",
          paras: [
            "Critics soon found a weak spot. How do you know a task is \"deep\"? Because people remember it better. And why do they remember it better? Because it's deep. Alan Baddeley pointed out in 1978 that this is [[circular|it uses its conclusion as its own evidence]]: without an independent way to measure depth, the theory can't be proven wrong.",
            "Then came a cleaner challenge. In 1977 Morris, Bransford and Franks used the same kinds of meaning and rhyme questions, but changed the test. On a normal test, meaning won as usual. On a <i>rhyming</i> test (\"was there a word that rhymes with <i>legal</i>?\"), the rhyme-processed words won. Deep wasn't always better. What mattered was whether learning <b>matched</b> the test. They called it <b>transfer-appropriate processing</b>.",
            "Most researchers today hold both ideas. Meaning helps on most tests because most real tests (and real life) ask about meaning. But the best preparation copies what you'll later have to do. Studying Spanish by reading meanings doesn't fully prepare you to <i>pronounce</i> or <i>spell</i>; practicing the exact skill does.",
            "Brain imaging later found that meaning-based encoding activates the left inferior frontal cortex more, and that how strongly some regions respond to an item while you study it predicts whether you'll remember it later (Wagner et al., 1998). The levels idea survived, but as a <i>tendency</i>, not a law."
          ],
          connection: "<b>Logic</b>: Baddeley's objection is a circular-reasoning charge, the same fallacy you can test with the validity tools. <b>Education</b>: \"teach to the test\" is half right: match the <i>kind</i> of processing, not the exact questions."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "You'll be tested on spelling Spanish words with accents. Based on transfer-appropriate processing, what's the best practice?", options: ["Read each word and think about its meaning", "Write each word from memory, then check the accents", "Read a list of the words aloud three times"], answer: 1,
            why: "The test asks you to produce spellings, so the practice should too. Meaning-only study wouldn't match the test." },
          { q: "A researcher says, \"Task X must be deep, because people remember it well.\" What's the problem?", options: ["It's circular: depth is defined by the result it's supposed to explain", "It's fine: memory is the best measure of depth", "Depth only applies to word lists"], answer: 0,
            why: "That's Baddeley's critique. Depth needs a measure that doesn't come from the memory test itself." },
          { q: "H.M. got better at mirror-drawing over several days but never remembered practicing. What does this show?", options: ["His hippocampus was fine", "Skill memory and memory for events can come apart", "He was faking"], answer: 1,
            why: "Procedural (skill) learning survived without the hippocampus; memory for episodes and facts didn't. Memory is more than one system." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "A friend says: \"I read the chapter three times, so I should know it.\" Using Craik & Tulving and the transfer-appropriate processing debate, explain what's wrong and what they should do instead.",
          focus: "repetition is shallow if meaning isn't processed; depth (meaning questions) predicts memory more than time or exposures; but practice should also match what the test or real use demands (TAP); a concrete better method",
          help: ["What did Craik & Tulving hold constant, and what did they change?", "What would a test that matches real use look like for your friend?"],
          min: 60,
          placeholder: "Reading three times\u2026",
          model: "Reading three times mostly repeats shallow processing: the eyes see the words again, but nothing forces thinking about meaning. Craik and Tulving kept time and words the same and only changed the question people answered, and meaning questions led to about four times the recognition. So my friend should ask why each idea is true and how it connects. But the debate adds a catch: practice should match how they'll use it. If the exam asks them to explain, they should practice explaining from memory, not just thinking deeply while reading.",
          selfCheck: ["Did you name what the study held constant?", "Did you use the debate, not only the original finding?", "Did you give a concrete better method?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Turn shallow moments into deep ones.",
          tasks: [
            "Next time you learn a new Spanish word, don't repeat it. Make a sentence about your own family with it. Check after 3 days whether it stuck better than one you only repeated.",
            "Pick one thing you will need to <i>do</i> (code, speak, explain). Write one practice task that matches that use exactly.",
            "Try the penny test on yourself: draw both sides of a US penny from memory, then compare. What did you never encode?"
          ],
          noteLabel: "What happened? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 2
    {
      id: "m2", unit: "u1", title: "The workbench, and the brain-training bust", subtitle: "Working memory, chunking, and a million-dollar failed promise",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ TRY IT",
          hook: "Hold this: 1 4 9 2 1 7 7 6 2 0 0 1. Hard. Now: 1492 \u00b7 1776 \u00b7 2001. Same twelve digits, and suddenly easy. Your memory didn't get bigger. What changed?",
          intro: "<b>Working memory</b> is the small workbench where you hold and use things right now: a phone number, the start of a sentence, the step you're on in a recipe.",
          cards: [
            { h: "About four, not seven", t: "Miller's famous \"7 \u00b1 2\" (1956) was an overestimate, inflated by hidden chunking. When grouping is blocked, people hold about <b>4 chunks</b> (Cowan, 2001).", ex: "Miller himself suspected his sevens were a \"Pythagorean coincidence.\"" },
            { h: "Chunks run on knowledge", t: "A chunk is a group that means something to <i>you</i>. Dates chunk only if you know the dates.", ex: "FBI\u00b7CIA\u00b7USA = 3 chunks; FBICIAUSA = 9 letters." },
            { h: "Experts have better chunks", t: "Chess masters recall real game positions after 5 seconds; with random boards, most of their edge disappears (Chase & Simon, 1973).", ex: "Same workbench, bigger pieces." },
            { h: "Two stores, one curve", t: "Recall a list and you remember the start (<b>primacy</b>) and end (<b>recency</b>) best. A 30-second distraction wipes out recency but not primacy (Glanzer & Cunitz, 1966).", ex: "The end was still on the workbench; the start had made it to long-term memory." }
          ],
          connection: "<b>Linguistics</b>: a whole phrase can be one chunk, which is why clear phrase structure makes long sentences easy (<i>Grammar Lab, idea 2</i>). <b>AI</b>: a chatbot's \"context window\" is a workbench too, just a very big one.",
          check: { q: "Glanzer & Cunitz made people count backward for 30 seconds before recalling a list. What happened?", options: ["Both ends of the curve dropped", "Recency vanished; primacy stayed", "Primacy vanished; recency stayed"], answer: 1,
            hint: "Which items were only on the workbench, and which had already moved to long-term memory?",
            why: "The last items were held only in working memory, so the counting pushed them out. The first items had been rehearsed into long-term memory." }
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "memory",
          intro: "Be the participant. Run your own <b>span test</b>, then a <b>serial position</b> list or two. Your results stay in this app, next to what the studies found.",
          after: "<b>Coding</b>: the span test is a loop that adds one digit per round, and the scoring is a comparison of two arrays (Code Lab ideas 2 and 4)."
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>The brain-training boom.</b> In 2008 a study trained people on a hard working-memory game (dual n-back) for weeks. Since then, dozens of trials have checked whether training working memory makes people smarter in general: better at reasoning, school, or work. What do the big reviews conclude?",
          options: ["Yes: about 10 IQ points after a month", "People get better at the game and similar tasks, but reliable gains beyond that mostly don't show up", "Training makes people worse at other tasks"],
          answer: 1,
          hint: "Think about what a game trains: the game itself, or reasoning in general?",
          why: "That's the consensus of the large reviews: <b>near transfer</b> (the trained task and close cousins) is real, but <b>far transfer</b> (reasoning, grades, everyday intelligence) mostly isn't."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Jaeggi 2008: the study that launched an industry",
          paras: [
            "In 2008 Susanne Jaeggi and colleagues published a paper in <i>PNAS</i> with a thrilling claim. People practiced the <b>dual n-back</b>: squares flash on a grid while letters play aloud, and you press a button whenever the square, or the letter, matches the one from <i>n</i> steps back. As you improve, <i>n</i> goes up. It's brutally hard.",
            "After training, people scored higher on a test of [[fluid intelligence|reasoning through new problems, as opposed to knowing facts]], and more training days meant bigger gains. If true, it meant intelligence could be trained like a muscle. The media ran with it, and a brain-training industry grew around the idea.",
            "But look at the design. The [[control group|the comparison group that doesn't get the treatment]] didn't do any training at all; they just came back for the test. So the trained group knew they were being \"trained\" and might have tried harder at the retest. The reasoning test was also given with a shortened time limit, and the samples were small.",
            "None of that means the authors cheated. It's how a promising first study usually looks. The real question is what happens when other labs try it, with better controls."
          ],
          connection: "<b>Logic</b>: \"trained people improved, so training caused it\" ignores other causes; this is the gap between correlation and cause. <b>Coding</b>: dual n-back is a simple loop with an array that remembers the last <i>n</i> items; you could build one later in Code Lab."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "What happened when others checked",
          paras: [
            "In 2013 Thomas Redick and colleagues repeated the training with an <b>active control group</b>: people who did an easy, engaging task for the same time, and so also believed they were in a training study. The n-back group got much better at n-back. On a broad set of intelligence and ability tests, they did no better than the controls.",
            "That same year, Monica Melby-Lerv\u00e5g and Charles Hulme pooled 23 studies in a [[meta-analysis|a study that combines the results of many studies]]. Training reliably improved tasks like the ones trained. Gains on reasoning, reading or arithmetic were small or absent, and studies with passive controls showed bigger \"effects\" than studies with active controls: a sign the early gains were partly expectation.",
            "In 2016 a large review by Daniel Simons and colleagues reached the same conclusion for commercial brain games. That year the U.S. Federal Trade Commission settled with Lumosity's maker for <b>$2 million</b> over claims that its games could improve performance at work and school and delay age-related decline. Some researchers, including Jaeggi's group, still argue that some people or some training designs do transfer. The debate is narrower now, not closed.",
            "The lesson reaches past brain games. When something trains a skill, expect gains in <b>that</b> skill. If you want to reason better in chemistry, practice reasoning in chemistry."
          ],
          connection: "<b>Education</b>: the old idea that Latin \"trains the mind\" failed the same test a century ago (Thorndike & Woodworth, 1901). <b>Law</b>: the FTC case shows a research debate turning into consumer protection."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "A study finds trained people improved more than people who did nothing. What's the strongest objection?", options: ["The sample was taken in a lab", "Expectation: the trained group knew they were trained, so a passive control can't rule it out", "The training was too short"], answer: 1,
            why: "Only an active control, which also feels like training, separates the training from the expectation." },
          { q: "Your Life Tracker shows 6 tasks for today. You can never remember all six without looking. What fits the research best?", options: ["Train working memory with an app first", "Group the tasks into 2\u20133 meaningful chunks (morning, errands, study)", "Read the list more slowly"], answer: 1,
            why: "Chunking uses knowledge to fit more into a ~4-chunk workbench. Training the workbench itself mostly doesn't transfer." },
          { q: "Chess masters lose most of their recall edge on random boards. This mainly shows that\u2026", options: ["their working memory isn't larger; their chunks are", "random boards are harder for everyone to see", "chess is about luck"], answer: 0,
            why: "If capacity were bigger, random boards would still be easy. Their advantage is knowledge-based chunks." },
          { q: "Why did Miller's \"7 \u00b1 2\" overestimate working memory?", options: ["People chunked the items without the researchers controlling for it", "Miller tested only experts", "Memory has shrunk since 1956"], answer: 0,
            why: "Items like digits get grouped automatically. Block the chunking, and the limit drops to about four." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "An ad says: \"Ten minutes a day of our brain games will make you sharper at work.\" Write a short, fair reply that a friend would find convincing. Use the active-control idea and near vs. far transfer.",
          focus: "near vs far transfer distinguished; passive vs active control and the expectation confound explained; cites a real finding (Redick 2013, Melby-Lerv\u00e5g & Hulme 2013, Simons 2016 or the FTC case); fair tone, doesn't overclaim that training does nothing",
          help: ["What will the games surely improve?", "Why do early studies look better than later ones?", "What would you recommend instead?"],
          min: 60,
          placeholder: "The games will probably make you better at\u2026",
          model: "The games will make you better at the games, and maybe at very similar tasks. That's near transfer, and it's real. But getting sharper at work is far transfer, and when labs compared trained people with an active control group that also believed it was being trained, the gains on reasoning mostly vanished (Redick, 2013). Early studies used do-nothing controls, so some of the effect was expectation. If you want to be sharper at a work skill, practice that skill.",
          selfCheck: ["Did you separate near from far transfer?", "Did you explain why active controls matter?", "Did you avoid claiming the games do nothing at all?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Work with your workbench, not against it.",
          tasks: [
            "Rewrite one cluttered to-do list (or a Life Tracker day) into three or four named chunks. Did it get easier to hold in mind?",
            "When you study, put the 2\u20133 key ideas at the <b>start</b> and say them again at the <b>end</b>. Primacy and recency do the rest.",
            "Find one \"brain\" product or claim (an app, a supplement, a video). Ask: what's the control group? Near or far transfer?"
          ],
          noteLabel: "What did you find? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 3
    {
      id: "m3", unit: "u1", title: "Why we forget, in brains and in AI", subtitle: "The forgetting curve, interference, sleep, and catastrophic forgetting in neural networks",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ STORY",
          hook: "In the 1880s Hermann Ebbinghaus memorized thousands of nonsense syllables (DAX, BUP, ZOL) just to measure how fast he lost them. A century later, AI researchers found their neural networks forgetting in a far stranger way: learn one new thing, lose almost everything old.",
          intro: "Forgetting isn't one thing. Memories can <b>fade</b>, get <b>crowded out</b> by other memories, or become <b>hard to find</b>.",
          cards: [
            { h: "The curve", t: "Loss is steep at first, then flattens. Murre & Dros repeated Ebbinghaus's study in 2015 and got nearly the same curve.", ex: "Most of the drop happens in the first day." },
            { h: "Interference", t: "Old learning gets in the way of new (<b>proactive</b>), and new learning blurs the old (<b>retroactive</b>).", ex: "Your old phone number keeps popping up; a new password erases the old one." },
            { h: "Time isn't the cause", t: "McGeoch (1932): \"Iron rusts in time, but time doesn't cause rust.\" What happens <i>during</i> the time is what matters.", ex: "Sleep right after learning protects it." },
            { h: "Forgotten \u2260 gone", t: "Relearning is faster than first learning. Ebbinghaus called this <b>savings</b>.", ex: "A Spanish word from childhood comes back fast." }
          ],
          connection: "<b>Learn folder</b>: the 1 \u2192 3 \u2192 7 \u2192 14 \u2192 30-day review gaps come from this curve (Chapter 8). <b>Spanish</b>: English and Spanish words for the same thing compete, a daily dose of interference for bilinguals.",
          check: { q: "You switch from Spanish class to French class and keep saying Spanish words in French. Which kind of forgetting is this?", options: ["Proactive interference", "Retroactive interference", "Simple decay"], answer: 0,
            hint: "Is the old learning disturbing the new, or the new disturbing the old?",
            why: "Spanish, learned first, is intruding on French: old interfering forward, so proactive." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Jenkins & Dallenbach, 1924.</b> People learned nonsense syllables, then either slept or stayed awake doing normal daytime things for 1\u20138 hours. Then they recalled. What happened?",
          options: ["Same forgetting: time is time", "Much less forgetting after sleep", "More forgetting after sleep: the brain clears memory at night"],
          answer: 1,
          hint: "Think McGeoch: does the clock cause forgetting, or what fills the time?",
          why: "After sleep, recall barely dropped; awake, it fell sharply. Their reading: less new input during sleep means less interference. One catch you'll see next: the study had only <b>two</b> participants."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Two students, a lab bed, and an argument against decay",
          paras: [
            "John Jenkins and Karl Dallenbach, at Cornell, tested just two students (the paper calls them H and Mc) over many sessions. Each learned lists of 10 nonsense syllables and was tested after 1, 2, 4 or 8 hours, sometimes after sleeping in the lab, sometimes after a normal day awake.",
            "After 8 hours awake, recall had dropped to roughly 1 syllable in 10. After 8 hours of sleep, it held at about 5 or 6. Their conclusion was bold for its time: forgetting is \"not so much a matter of the decay of old impressions\" as of \"the interference, inhibition, or obliteration of the old by the new.\"",
            "With only two people, this is a [[case series|careful tests on a few individuals rather than a large group]], not proof. But the pattern held up in better studies. Modern research adds something Jenkins and Dallenbach couldn't see: during deep sleep, the <b>hippocampus replays</b> the day's patterns and the cortex gradually absorbs them, a process called <b>consolidation</b>. Sleep may protect memories <i>and</i> actively strengthen them.",
            "Murre and Dros's 2015 replication of Ebbinghaus found a small bump in the curve at the 24-hour point: memory a day later was slightly <i>better</i> than expected. A night of sleep sat in between."
          ],
          connection: "<b>Brain</b>: the replay is visible in rats: place cells that fired as a rat ran a maze fire again in the same order during sleep, sped up. <b>Your life</b>: studying right before sleep isn't a myth."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Catastrophic forgetting: what AI taught psychology",
          paras: [
            "In 1989 Michael McCloskey and Neal Cohen trained a neural network on simple addition facts with 1 (1+1, 1+2\u2026), then trained it on facts with 2. It learned the 2s fine and <b>lost almost all the 1s</b>. People never forget like that. They called it <b>catastrophic interference</b>. Because a network stores everything in the same shared connections, new learning overwrites old learning.",
            "In 1995 James McClelland, Bruce McNaughton and Randall O'Reilly proposed a fix that is also a theory of the brain: <b>complementary learning systems</b>. The hippocampus learns new things fast and keeps them apart. The cortex learns slowly, and only by mixing new memories in with old ones, replayed again and again, mostly during sleep. Two systems, because one system can't be both fast and stable.",
            "Modern AI uses the same trick under a new name: <i>experience replay</i> and mixing old training data with new. And the theory makes a human prediction you've already met: <b>interleaving</b> (mixing topics) beats blocking (one topic at a time) for long-term learning, because that's how the slow system wants its input.",
            "The live debate is the old one in new form. Some researchers (Hardt, Nader & Nadel, 2013) argue the brain also <b>actively erases</b> memories, a kind of decay on purpose that keeps memory useful. Others argue almost all forgetting is interference and retrieval failure. Both sides agree on one thing: forgetting is partly a feature."
          ],
          connection: "<b>Coding</b>: a neural network is loops of multiply-and-add over weights, built from the same grammar as Code Lab idea 4. <b>Learn folder</b>: <i>learn-review mix</i> quizzes across libraries because interleaving suits the slow system."
        },
        { type: "lab", label: "Lab", principle: "Learning by modeling", lab: "forgetting",
          intro: "Now test the theories on a model. Each line is one memory over 60 days. Change how deeply it was learned, how much each review helps, and when you review. Try the challenge before reading the table.",
          after: "<b>Coding</b>: the simulator is a loop that steps through time, like the Euler loop in Code Lab idea 4. <b>Learn folder</b>: your review gaps (1 \u2192 3 \u2192 7 \u2192 14 \u2192 30) are the green line."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "What's the biggest weakness of Jenkins & Dallenbach (1924)?", options: ["It used nonsense syllables", "Only two participants, so it can't show how general the effect is", "It tested people at night"], answer: 1,
            why: "Two people is a case series. The finding needed later, larger studies, which mostly confirmed it." },
          { q: "A network learns task B and loses task A. Following complementary learning systems, what fix fits best?", options: ["Train on B longer", "Mix stored examples of A in while training on B", "Make the network smaller"], answer: 1,
            why: "Interleaved replay lets slow, shared weights absorb new learning without overwriting old." },
          { q: "You learned 40 Spanish words a month ago and \"forgot\" them. Relearning takes 10 minutes instead of 40. This shows\u2026", options: ["savings: a trace survived", "decay: they were erased", "proactive interference"], answer: 0,
            why: "Faster relearning means something was still stored. Forgotten isn't gone." },
          { q: "\"Iron rusts in time, but time doesn't cause rust.\" McGeoch's point applied to forgetting is that\u2026", options: ["forgetting is caused by what happens during the delay, not by time itself", "memories never fade", "rust and memory are both chemical"], answer: 0,
            why: "Time is just the container. Interference, or lack of sleep, is what does the damage." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain why studying one subject for 3 hours straight, then switching to the next, might be a bad plan. Use interference, sleep, and complementary learning systems. Then propose a better weekly plan.",
          focus: "blocking vs interleaving; retroactive interference between similar material; sleep/consolidation between sessions; CLS: slow cortical learning needs mixed, spaced input; a concrete plan with spacing + mixing",
          help: ["Which subjects are similar enough to interfere?", "Where does sleep go in your plan?"],
          min: 70,
          placeholder: "Three hours of one subject\u2026",
          model: "Three hours of one subject crams lots of similar material together, which invites interference, and gives the slow, cortical system only one big batch to absorb. Complementary learning systems says the cortex learns best from mixed input replayed over time, mostly during sleep. A better week: shorter sessions on two or three subjects each day, mixing them, reviewing yesterday's material first, and putting the hardest material before a night's sleep. Very similar subjects, like Spanish and French vocabulary, go on different days.",
          selfCheck: ["Did you use all three ideas?", "Is your plan concrete (times, mixing, sleep)?", "Did you avoid saying time alone causes forgetting?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Work with sleep and interference.",
          tasks: [
            "Put one 15-minute review block in your Life Tracker in the evening, for whatever you learned that day. Then sleep.",
            "Find a pair of things you keep mixing up (two passwords, two Spanish words, two formulas). Write one sentence that contrasts them directly.",
            "Run <i>/learn-review mix</i> once this week instead of single-subject reviews."
          ],
          noteLabel: "What did you notice? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 4
    {
      id: "m4", unit: "u1", title: "Testing is how you learn", subtitle: "Retrieval practice, the illusion of fluency, and where the effect gets weaker",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "Students in a 2006 study were sure rereading had worked better than testing themselves. A week later, the self-testers remembered about 50% more. Why does the better method feel worse?",
          intro: "Pulling something out of memory doesn't just measure what's there. It <b>changes</b> it.",
          cards: [
            { h: "The testing effect", t: "Recalling information strengthens it more than restudying for the same time. Also called <b>retrieval practice</b>.", ex: "Flashcards with the answer covered, not uncovered." },
            { h: "Desirable difficulty", t: "Some struggle during learning helps later memory (Bjork, 1994). Effortful recall is one of these.", ex: "If it feels too easy, it's probably doing little." },
            { h: "The fluency trap", t: "Rereading makes the page feel familiar, and we mistake that easy feeling for knowing.", ex: "Recognizing a word \u2260 being able to produce it." },
            { h: "Feedback matters", t: "Testing helps most when you check your answer. Without feedback, a wrong answer can get stronger too.", ex: "Every Try step in these apps shows you why." }
          ],
          connection: "<b>Spanish</b>: talking with family is retrieval practice; reading alone mostly isn't. <b>Coding</b>: writing code from a blank editor is the testing effect; reading code is restudy.",
          check: { q: "Why did rereaders in the 2006 study feel more confident?", options: ["They had learned more", "Rereading made the text feel fluent, and they read fluency as knowing", "They were tested less, so they were less tired"], answer: 1,
            hint: "Their confidence was high, but their scores a week later weren't. What was the confidence based on?",
            why: "Familiarity feels like mastery. That's the fluency trap, and it's why students choose the weaker method." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Roediger & Karpicke, 2006.</b> Students read a short science passage. Group A read it four times. Group C read it once, then took three recall tests on it (no feedback). Five minutes later, A did a little better. What about one week later?",
          options: ["A still did better: more reading, more learning", "C did much better: roughly 61% vs 40% recalled", "Both groups had forgotten everything"],
          answer: 1,
          hint: "The five-minute test measures what's still fresh. A week later measures what was really learned.",
          why: "C recalled about <span class=\"stat\">61%</span>; A about <span class=\"stat\">40%</span>. The winner flipped with the delay, which is exactly why the fluency trap fools us: we judge by how things feel <i>now</i>."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Read four times, or test three times?",
          paras: [
            "Henry Roediger and Jeffrey Karpicke, at Washington University in St. Louis, gave students short passages about topics like sea otters and the sun. In the key experiment there were three schedules of four 5-minute periods: <b>SSSS</b> (study four times), <b>SSST</b> (study three times, test once) and <b>STTT</b> (study once, then three tests where they wrote down all they could).",
            "At 5 minutes, repeated study won slightly. At one week, the order flipped completely: the more testing, the better recall, with STTT at about 61% and SSSS at about 40%. The testers had spent less time looking at the passage and remembered more of it.",
            "Then the authors asked the students to predict their own performance a week later. The SSSS group gave the <b>highest</b> predictions, while their actual recall was lowest. Our sense of how well we've learned is built on fluency, and fluency is what rereading builds.",
            "In 2011 Karpicke and Janell Blunt raised the stakes in <i>Science</i>. Retrieval practice beat <b>concept mapping</b>, a popular deep-processing method, even on a final test that asked students to draw concept maps. Recall didn't just help with simple facts; it helped with connections too."
          ],
          connection: "<b>Brain</b>: one leading explanation is that each retrieval rebuilds the memory and adds new routes to it, which links to idea 5 (memory rebuilds). <b>Education</b>: low-stakes classroom quizzes improve exam scores, according to a 2021 review of classroom studies (Agarwal et al.)."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Does it work for complex material?",
          paras: [
            "In 2015 Tamara van Gog and John Sweller made a sharp argument: the testing effect shrinks, and may even disappear, as material gets more [[complex|made of many parts you must hold together at once]]. Their reasoning came from <b>cognitive load theory</b>: if a problem already fills working memory, a test adds struggle without adding learning. For novices on hard problems, studying a worked example may beat trying to recall.",
            "Karpicke and Althea Aue replied in the same journal. Many \"complex\" studies, they argued, didn't really test retrieval. Some had students solve problems with materials in front of them, and some skipped feedback. When retrieval is real and followed by feedback, they found the effect holds for complex material too.",
            "Both sides now agree on a lot. Retrieval needs to be <b>possible</b>: if you can't recall anything, you're guessing, so study a worked example first. And it needs <b>feedback</b>. The disagreement is about where the line sits for novices facing very hard problems.",
            "That's why each app in your Learn folder runs <i>Watch</i> or <i>Meet</i> before <i>Try</i>. You see the idea worked out, then you retrieve it, then you see why. The sequence is the compromise between the two camps."
          ],
          connection: "<b>Coding</b>: Code Lab's hints before solutions follow the same rule: struggle, but not with an empty head. <b>Logic</b>: Karpicke's reply is a classic move: question whether the studies measured what they claimed (validity of the measure)."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "You have 30 minutes before a chemistry quiz. Which use of the time fits the evidence best?", options: ["Reread the notes twice", "Cover the notes, write what you remember, then check", "Highlight the most important parts"], answer: 1,
            why: "Recall, then feedback. Rereading and highlighting build fluency more than memory." },
          { q: "A beginner can't recall anything about a brand-new type of problem. According to the debate, what should come first?", options: ["More testing, to struggle harder", "A worked example, then retrieval with feedback", "Skip it and come back next week"], answer: 1,
            why: "Retrieval has to be possible. With nothing to retrieve, a worked example lowers load first." },
          { q: "Karpicke & Blunt (2011) found retrieval practice beat concept mapping even on a concept-map test. Why is that surprising?", options: ["The test matched concept mapping, so transfer-appropriate processing predicts mapping should win", "Concept maps are a newer method", "Retrieval is usually slower"], answer: 0,
            why: "Matching study to test usually wins (idea 1), so retrieval beating mapping on mapping's own test is striking." },
          { q: "Which practice could strengthen a mistake?", options: ["Self-testing with no answer key", "Self-testing then checking answers", "Rereading a correct textbook"], answer: 0,
            why: "Retrieving a wrong answer without feedback can strengthen the wrong answer." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Design a 20-minute study routine for one subject you're learning now (Spanish, chemistry, code\u2026). Justify each part with Roediger & Karpicke, the fluency trap, and the van Gog\u2013Karpicke debate.",
          focus: "retrieval before rereading; feedback after each retrieval; a worked example or brief study first if the material is brand new; spacing over days; recognizes fluency as a misleading signal; specific to one real subject",
          help: ["What happens in minutes 0\u20135, 5\u201315, 15\u201320?", "Where do you check answers?", "What do you do when you can't recall anything?"],
          min: 70,
          placeholder: "Subject: \u2026 Minutes 0\u20135:",
          model: "Subject: Spanish verb forms. 0\u20133 min: look at one worked example of the new tense, because I can't retrieve what I've never seen (van Gog & Sweller). 3\u201313 min: write sentences from memory about my family using it, then check every one (retrieval + feedback; Roediger & Karpicke). 13\u201317 min: retrieve yesterday's tense without looking. 17\u201320 min: note what felt easy but was wrong, because easy isn't proof (fluency trap). Repeat with growing gaps.",
          selfCheck: ["Does retrieval come before rereading?", "Is there feedback after each retrieval?", "Did you plan for when you can't recall anything?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "A one-week experiment on yourself.",
          tasks: [
            "Pick 20 words from your Spanish <i>Words.md</i>. Split them in half. Reread 10 three times; test yourself on the other 10 three times (cover, recall, check). Test all 20 in a week. Which half won?",
            "Before rereading anything this week, close it and write down what you remember first.",
            "Notice one moment when something felt known but wasn't. Write it down: that's the fluency trap caught live."
          ],
          noteLabel: "Your experiment's result (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 5
    {
      id: "m5", unit: "u1", title: "Memory rebuilds the past", subtitle: "False memories, eyewitnesses in court, and a debate about confidence",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ CASE",
          hook: "In 1984 Jennifer Thompson picked Ronald Cotton out of a lineup as the man who attacked her, and was certain. He served over ten years before DNA showed it was someone else. She had tried hard to remember his face. How can a memory be vivid, sincere and wrong?",
          intro: "Remembering isn't replaying a file. Each time, the brain <b>rebuilds</b> the event from pieces, and fills the gaps with what fits.",
          cards: [
            { h: "Reconstruction", t: "Bartlett (1932) had English students retell a Native American story, <i>The War of the Ghosts</i>. Each retelling got shorter and more English: unfamiliar parts were dropped or changed to fit.", ex: "\"Canoes\" became \"boats\"." },
            { h: "Misinformation", t: "Information you meet <i>after</i> an event can blend into your memory of it.", ex: "A leading question can add things you never saw." },
            { h: "Reconsolidation", t: "When a memory is recalled, it becomes changeable for a while before it's stored again (Nader, 2000, in rats).", ex: "Each recall is a chance to edit." },
            { h: "In court", t: "Mistaken eyewitness identification played a part in about <b>7 in 10</b> of the convictions later overturned by DNA evidence (Innocence Project).", ex: "Cotton and Thompson later wrote a book together." }
          ],
          connection: "<b>Idea 4</b>: retrieval strengthens memories, and also opens them to change. The same mechanism that makes testing work makes misinformation stick. <b>AI</b>: chatbots that \"confabulate\" fill gaps with plausible content, a rough machine cousin of reconstruction.",
          check: { q: "Why did Bartlett's students change \"canoes\" to \"boats\"?", options: ["They misheard the story", "Memory fills gaps with what fits our own culture and expectations", "Boats and canoes are the same thing"], answer: 1,
            hint: "Which version would feel more \"normal\" to an English student in 1932?",
            why: "Rebuilding uses our own schemas: the familiar replaces the strange without us noticing." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Loftus & Palmer, 1974.</b> People watched a film of a car crash, then were asked: \"About how fast were the cars going when they <i>hit</i> each other?\" Others heard <i>smashed</i> instead of <i>hit</i>. A week later, everyone was asked: \"Did you see any broken glass?\" There was none in the film. What happened?",
          options: ["No difference: one word can't change a memory", "The \"smashed\" group reported broken glass about twice as often", "Everyone correctly said no glass"],
          answer: 1,
          hint: "If \"smashed\" changed how fast people thought the cars were going, what else might it change?",
          why: "<span class=\"stat\">32%</span> of the \"smashed\" group said yes, vs <span class=\"stat\">14%</span> for \"hit\" and 12% with no speed question. A single verb rebuilt the scene."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "One verb, and a crash that changed",
          paras: [
            "Elizabeth Loftus and John Palmer ran two experiments. In the first, the verb in the question changed people's speed estimates: about 41 mph for <i>smashed</i>, 34 for <i>hit</i>, 32 for <i>contacted</i>. The cars and film were identical. Only one word differed.",
            "That alone could be a reporting [[bias|a push toward one answer]]: maybe people just answered to please the questioner. So the second experiment came back a week later with a question about broken glass, which had never been in the film. The \"smashed\" group was more than twice as likely to say yes. The word hadn't only shaped the answer; it had shaped the <b>memory</b>.",
            "Loftus pushed further. In the 1995 \"lost in the mall\" study, family members helped researchers plant a false story: that the person had been lost in a shopping mall as a child. About a quarter of participants came to remember it, some in detail. Later studies using doctored photos (a fake childhood balloon ride) got higher rates.",
            "Research like this changed how police are advised to run lineups: officers who don't know who the suspect is, a warning that the culprit may not be present, and <b>recording the witness's confidence right away</b>, before anything can contaminate it. In 2011 the New Jersey Supreme Court (<i>State v. Henderson</i>) required juries to be told about these findings."
          ],
          connection: "<b>Linguistics</b>: the hit/smashed result is word choice, a verb's meaning, shaping thought. Watch for it in how news and family stories describe events. <b>Law</b>: the 2014 National Academy of Sciences report <i>Identifying the Culprit</i> built on this work."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Should we trust a confident eyewitness?",
          paras: [
            "For decades the lesson from this research was simple: confidence doesn't mean accuracy, so don't trust certain witnesses. Jennifer Thompson was certain. In 2017 John Wixted and Gary Wells, two leading eyewitness researchers, argued that this lesson is <b>half wrong</b>.",
            "Their review found that at the <b>first</b> identification, under fair conditions (a fair lineup, a blind officer, no hints), high confidence is a strong sign of accuracy: high-confidence first picks are usually right. The trouble comes <b>later</b>. Confidence grows with feedback (\"Good, you picked our suspect\"), with retelling, and with time before trial. By the courtroom, a witness's certainty can be mostly rebuilt.",
            "So in Thompson's case, the question becomes: how confident was she the <i>first</i> time, and what happened after? She has said she hesitated at first and her certainty grew. Critics of Wixted and Wells reply that real cases rarely meet the \"fair conditions\" standard, so the rule is hard to apply in practice.",
            "A second, older debate sits underneath. In the 1990s \"memory wars,\" some therapists helped clients \"recover\" repressed memories of abuse; Loftus and others argued many were false memories built by suggestion. The field still argues about how often full false memories form: re-analyses of the implant studies give estimates from about 15% to 30%, depending on how strictly \"remembering\" is scored."
          ],
          connection: "<b>Idea 4</b>: the first test is the cleanest; every later retrieval can rebuild. <b>Logic</b>: \"confidence never means accuracy\" was an overgeneralization; the evidence supports a conditional claim: <i>if</i> fair first test, <i>then</i> confidence is informative."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "A detective tells a witness, \"Great, that's the guy we suspected.\" According to Wixted & Wells, what will this most likely change?", options: ["Nothing: the pick is already made", "The witness's confidence at trial, making it less informative", "The witness's eyesight"], answer: 1,
            why: "Feedback inflates later confidence. Only the first, uncontaminated confidence is a good signal." },
          { q: "Why did Loftus & Palmer add the broken-glass question a week later?", options: ["To check whether the verb changed the memory, not just the answer", "To test eyesight", "Because the speed estimates were too low"], answer: 0,
            why: "Speed estimates could just be answering style. Remembering glass that wasn't there shows the memory itself changed." },
          { q: "Retrieval strengthens memory (idea 4) and also opens it to change. A practical consequence for your Spanish practice is\u2026", options: ["Never test yourself", "Check your answers right after recall, so the corrected version is what's re-stored", "Only reread"], answer: 1,
            why: "Recall makes a memory editable; feedback makes sure the edit is the right one." },
          { q: "\"Confidence never means accuracy.\" What's the best correction?", options: ["Confidence always means accuracy", "Confidence at a fair first test is informative; later confidence can be inflated", "Confidence only matters for children"], answer: 1,
            why: "It's a conditional claim: under fair first-test conditions, confidence and accuracy go together." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Think of a family story that gets told often (a trip, a fight, a funny moment). Using reconstruction, misinformation and reconsolidation, explain how different relatives could now remember it differently, and each be sincere.",
          focus: "each retelling is a retrieval that rebuilds and re-stores (reconsolidation); details from others' tellings or photos blend in (misinformation); gaps filled from schemas (Bartlett); sincerity vs accuracy distinguished; no accusation of lying",
          help: ["What gets added each time the story is told?", "Who heard whose version?", "Which details would schemas fill in?"],
          min: 70,
          placeholder: "The story of\u2026",
          model: "The story of the year the truck broke down on the way to Colima gets told every Christmas. Each telling is a retrieval, and each retrieval makes the memory editable before it's stored again. My t\u00edo's version has a storm because he once mixed it up with a different trip, and now my cousins remember the storm too: that's misinformation from his retelling. The parts nobody really saw get filled in with what usually happens on road trips, like Bartlett's students did. So everyone is sincere, but each person's memory is partly rebuilt from the tellings, not the trip.",
          selfCheck: ["Did you use all three mechanisms?", "Did you separate sincere from accurate?", "Did you point to where a new detail entered?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Catch rebuilding as it happens.",
          tasks: [
            "Ask two relatives, separately, to tell the same family story. Note three details that differ. Which ones look like schema fill-ins?",
            "Next time you write about your day in your Life Tracker or a journal, write it that night, not days later: first retrieval is the cleanest.",
            "In one news story this week, find a verb doing Loftus's \"smashed\" work: a word that shapes how big an event feels."
          ],
          noteLabel: "What differed? (optional)"
        }
      ]
    },
    // ================================================================ UNIT 2 · ATTENTION
    // ---------------------------------------------------------------- 1
    {
      id: "a1", unit: "u2", title: "The bottleneck: what gets in", subtitle: "The cocktail party, your own name, and the 60-year fight over where the filter sits",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "At a loud party you can follow one voice and tune out the rest. Then someone across the room says your name, and you hear it instantly. If you were really tuning them out, how did your name get through?",
          intro: "<b>Attention</b> is the brain choosing what to process deeply, because it can't process everything. The question for 60 years: <i>where</i> does that choice happen?",
          cards: [
            { h: "Shadowing", t: "Cherry (1953) played two messages, one to each ear, and had people repeat one aloud. They noticed if the ignored voice switched from male to female, but not when it switched to German.", ex: "Physical features got through; meaning seemed not to." },
            { h: "Early filter", t: "Broadbent (1958): a filter picks a channel by physical features (which ear, which voice) <b>before</b> meaning is processed. Everything else is dropped.", ex: "Like tuning a radio to one station." },
            { h: "Your name breaks it", t: "Moray (1959) slipped people's own names into the ignored ear. About <b>a third</b> noticed. A filter that blocks meaning shouldn't let a name through.", ex: "The cocktail party effect." },
            { h: "A volume knob", t: "Treisman (1964): the filter doesn't block, it <b>turns down</b> ignored input. Important words (your name, \"fire\") have low thresholds, so even a weak signal triggers them.", ex: "Attenuation, not a wall." }
          ],
          connection: "<b>Diff Eq (Mode Lab, idea 6)</b>: Treisman's attenuator is a gain, like a transfer function that shrinks some inputs instead of deleting them. <b>Cognition Lab idea 2</b>: the workbench and the filter turn out to be linked (see The study).",
          check: { q: "Moray found about a third of people heard their name in the ignored ear. Which model does that hurt most?", options: ["Broadbent's early filter, which blocks meaning before it's processed", "Treisman's attenuation, which turns ignored input down", "Neither; names are physical features"], answer: 0,
            hint: "Which model says meaning can't get through at all?",
            why: "Recognizing a name requires processing meaning. If the early filter blocked meaning completely, nobody should notice. Treisman's model predicts exactly this: weak signals still trigger very familiar words." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Conway, Cowan & Bunting, 2001.</b> They repeated the own-name test and also measured each person's working memory span. Who noticed their name in the ignored ear more often?",
          options: ["High-span people: a bigger workbench catches more", "Low-span people: they're worse at keeping the ignored ear out", "No difference: name detection is automatic"],
          answer: 1,
          hint: "Think of working memory as the thing that <i>holds the goal</i> (\"only follow the left ear\").",
          why: "<span class=\"stat\">65%</span> of low-span people heard their name, versus <span class=\"stat\">20%</span> of high-span people. A strong workbench keeps the goal active and blocks distraction better, including useful distraction."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "When a bigger workbench makes you miss your own name",
          paras: [
            "In 1995 Noelle Wood and Nelson Cowan reran Moray's own-name test with modern controls, partly because Moray's 1959 sample was tiny. The effect held: about 35% of people noticed their name in the [[unattended channel|the input you were told to ignore]]. Something about meaning does leak through.",
            "Then in 2001 Andrew Conway, Cowan and Michael Bunting asked <i>who</i> it leaks through for. They split people by working memory span, using a task where you hold words while solving math. The result flipped the intuition: <b>65%</b> of low-span people heard their name, but only <b>20%</b> of high-span people did.",
            "Their explanation ties Unit 1 to Unit 2. Working memory isn't only a store; it's what keeps your goal active (\"shadow the left ear\"). A strong workbench holds the goal firmly and suppresses everything else, your name included. A weaker one lets the goal slip, so attention wanders over to the other ear. This view, [[executive attention|working memory as the ability to keep a goal active against distraction]], is now one of the main theories of what working memory span measures.",
            "So the cocktail party effect isn't proof of a great filter. Partly it's a <i>failure</i> of focus that sometimes pays off. That reframes Cognition Lab idea 2: a high span isn't just holding more; it's protecting what you're holding."
          ],
          connection: "<b>Cognition Lab idea 2</b>: the brain-training studies tried to grow this exact ability, with little far transfer. <b>Coding</b>: keeping a goal active is like a variable that each step checks; lose it and the loop wanders."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Early or late? The answer was \"it depends on load\"",
          paras: [
            "By the 1960s there were two camps. <b>Early selection</b> (Broadbent, Treisman): the filter acts on physical features, before full meaning. <b>Late selection</b> (Deutsch & Deutsch, 1963): <i>everything</i> is processed for meaning, and selection only decides what reaches awareness and action. Each side had experiments, and the fight ran for 30 years.",
            "In 1995 Nilli Lavie proposed a way out: [[perceptual load|how much the main task demands of perception]] decides where selection happens. If the main task is easy, spare capacity spills over and distractors get processed for meaning (late selection). If it's hard, there's nothing left over, so distractors are dropped early. Both camps were right, under different conditions.",
            "Load theory makes testable, sometimes strange predictions. A harder visual task should <i>reduce</i> distraction from irrelevant pictures, and in many experiments it does. But load in <b>working memory</b> works the other way: holding a lot in mind makes you <i>more</i> distractible, because the goal-keeping system is busy. Same word, \"load\", opposite effects.",
            "The practical upshot is real. Easy, boring tasks invite distraction, because you have capacity to spare. That's part of why studying with low-effort rereading lets your phone win, while hard retrieval practice crowds it out."
          ],
          connection: "<b>Logic</b>: \"both camps were right under different conditions\" is a scope fix: each claim was true for a range of cases, and the error was stating it for all. <b>Cognition Lab idea 1</b>: shallow tasks leave room for the mind to drift."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "According to load theory, when are you most likely to be distracted by a TV playing in the background?", options: ["While doing an easy, low-effort task", "While doing a very hard visual task", "Load doesn't matter"], answer: 0,
            why: "Low perceptual load leaves spare capacity, which spills over to the TV." },
          { q: "Cherry's listeners noticed a voice change from male to female but not a switch to German. What did that suggest?", options: ["Ignored input is filtered by physical features before meaning", "People can't hear the ignored ear at all", "Meaning is processed fully in both ears"], answer: 0,
            why: "Pitch got through; language identity (meaning-level) didn't. That's the evidence that inspired early selection." },
          { q: "Why did high working memory span people notice their own name LESS often?", options: ["They held the shadowing goal more firmly, suppressing the other ear", "They have worse hearing", "Their names are less familiar to them"], answer: 0,
            why: "Executive attention: strong goal maintenance blocks distraction, useful or not." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Your name cuts through a noisy party. Explain what this tells us about where attention filters information, using Broadbent, Treisman and the 2001 working memory finding.",
          focus: "Broadbent: early filter by physical features, blocks meaning; own-name effect (~1/3) contradicts a complete block; Treisman: attenuation + low thresholds for important words; Conway et al.: low-span people notice more (65% vs 20%), so noticing partly reflects goal slips",
          help: ["What would Broadbent's filter predict for your name?", "Why might a person with a strong working memory miss it?"],
          min: 60,
          placeholder: "If attention were a wall…",
          model: "If attention were a complete early filter, as Broadbent proposed, ignored speech would be blocked before its meaning was processed, so your name couldn't get through. But about a third of people notice it. Treisman's fix is that the filter turns ignored input down rather than off, and important words like your own name need only a weak signal to be recognized. The 2001 study adds a twist: low-span people noticed their name far more often (65% vs 20%), so noticing partly reflects the goal slipping, not a better filter.",
          selfCheck: ["Did you say what each model predicts?", "Did you use the 65% vs 20% result?", "Did you avoid saying the brain processes everything fully?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Watch your own filter.",
          tasks: [
            "Next time you're in a noisy place (a family gathering, a café), notice which voices you catch without trying. Are they names, Spanish vs English, or emotional words?",
            "Before your next study block, rate the task: easy or hard? If it's easy, add retrieval (close the notes and write) to raise the load and crowd out distraction.",
            "When something grabs you mid-task, ask: was it loud (physical), or did it matter to me (meaning)?"
          ],
          noteLabel: "What got through? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 2
    {
      id: "a2", unit: "u2", title: "Looking isn't seeing", subtitle: "Inattentional blindness, change blindness, and the gorilla in the lung scan",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ GORILLA",
          hook: "In 2013, researchers put a gorilla, 48 times the size of a typical nodule, into a lung CT scan and asked expert radiologists to look for cancer. 20 of 24 didn't report it. Eye tracking showed most of them had looked right at it.",
          intro: "We feel like we see the whole scene in detail. In fact we see in detail mostly <b>what we attend to</b>, and fill in the rest with a rough guess.",
          cards: [
            { h: "Inattentional blindness", t: "Busy with one task, people miss an unexpected thing in plain view. In Simons & Chabris (1999), about <b>half</b> of viewers counting basketball passes missed a person in a gorilla suit walking through.", ex: "Not about eyesight; about attention." },
            { h: "Change blindness", t: "People often miss large changes between two views if the change happens during a blink, a cut, or a flicker.", ex: "Film continuity errors go unnoticed all the time." },
            { h: "The door study", t: "Simons & Levin (1998): a stranger asks directions; two men carry a door between them; the stranger is swapped for a different person. About half didn't notice they were now talking to someone else.", ex: "Different height, clothes and voice." },
            { h: "A sparse picture", t: "The brain doesn't store a full photo of the scene. It keeps the gist and a few attended details, and checks the world again when it needs more.", ex: "\"The world as its own memory.\"" }
          ],
          connection: "<b>Cognition Lab idea 5 (Memory)</b>: eyewitnesses rebuild scenes from gist, which is why confident witnesses can be wrong. <b>Organic Chemistry</b>: reading a mechanism, you miss the stereocenter you weren't looking for.",
          check: { q: "Why did radiologists miss a huge gorilla in the scan?", options: ["Their attention was set for nodules, so an unexpected shape wasn't processed as a target", "The gorilla was too small to see", "Radiologists have worse vision than others"], answer: 0,
            hint: "Eye tracking showed many looked right at it. So the eyes weren't the problem.",
            why: "Their attentional set was tuned to small, nodule-like things. Looking at something isn't the same as attending to it." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Chabris et al., 2011.</b> People jogged behind a researcher at night for about 3 minutes, counting his head touches, and passed a staged fistfight 8 meters off the path. How many noticed the fight?",
          options: ["Nearly everyone: a fight is loud and violent", "About a third", "Almost no one"],
          answer: 1,
          hint: "The study was inspired by a real case: a Boston police officer who ran right past a beating while chasing a suspect, and said he saw nothing.",
          why: "Only <span class=\"stat\">35%</span> noticed at night, and <span class=\"stat\">56%</span> in daylight. The officer, Kenny Conley, had been convicted of lying about not seeing it; the conviction was later overturned on other grounds."
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "flicker",
          intro: "The <b>flicker test</b> (Rensink, O'Regan & Clark, 1997). Two versions of a picture alternate with a blank between them. One thing differs. Tap it as soon as you find it. Three rounds.",
          after: "<b>Coding</b>: the flicker is a loop that swaps two pictures with a blank in between, and a timer that stops at the right tap (Code Lab idea 2)." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "The gorilla, and why harder counting hid it better",
          paras: [
            "Daniel Simons and Christopher Chabris filmed two teams, one in white and one in black, passing basketballs. Viewers counted the white team's passes. Partway through, a woman in a gorilla suit walked into the middle, faced the camera, thumped her chest, and walked off. She was on screen for about five seconds.",
            "Across conditions, about <b>half</b> of viewers didn't see her. Two details made the study more than a party trick. First, a <i>harder</i> version (counting bounce passes and aerial passes separately) produced more misses: more load on the main task, more blindness. Second, people watching the <i>white</i> team missed the black gorilla more than people watching the black team. Attention was tuned to a color, and the gorilla didn't match it.",
            "This is [[attentional set|the features you are currently tuned to look for]] at work. The 2013 radiology study by Trafton Drew, Melissa Võ and Jeremy Wolfe showed it isn't a novice problem: experts' sets are tighter, and anything outside them can vanish. Change blindness shows the same thing from the other side. In the flicker test, the blank wipes out the motion signal that would normally pull your attention to the change, so you have to search item by item.",
            "There's a live question about what \"blind\" means. Did people never perceive the gorilla, or perceive it and forget it instantly? Jeremy Wolfe called the second option [[inattentional amnesia|seeing something briefly but never storing it, so it can't be reported]]. For a courtroom or a hospital, the difference barely matters: an unreported thing is a missed thing."
          ],
          connection: "<b>Law</b>: eyewitness testimony assumes people saw what was in front of them. <b>AI</b>: image models can also miss \"out-of-distribution\" objects they weren't trained to expect, a machine attentional set."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Does expertise protect you, or make you blinder?",
          paras: [
            "You might expect experts to catch more, and in their own domain they do catch more of what they look for. Radiologists find nodules novices miss. But Drew, Võ and Wolfe showed expertise also <b>narrows</b> the set, so unexpected things outside it can be missed even by people looking straight at them.",
            "Other studies find the opposite pattern for <i>meaningful</i> surprises. Experienced drivers are better than new drivers at spotting a hazard that appears suddenly, because they know where hazards come from. Expertise helps with unexpected things the expert's schema says are possible, and hurts with things the schema says are irrelevant.",
            "Training to avoid blindness is hard, because you can't attend to everything. The practical fixes are procedural, not mental: checklists that force a look at specific places, a second reader who looks with a different goal, and deliberately changing your search goal on a second pass (\"now look for anything that doesn't belong\"). Aviation and surgery adopted checklists partly for this reason.",
            "And one reassuring finding: people who know about the gorilla still miss <i>other</i> unexpected events. In Simons's 2010 \"Monkey Business Illusion\", viewers who knew to watch for the gorilla spotted it, but were no better at noticing that the curtain changed color. Knowing about blindness doesn't cure it; procedures do."
          ],
          connection: "<b>Cognitive Psychology › schemas</b>: the same schema that helps you predict also defines what you'll ignore. <b>Diff Eq exams</b>: a second pass with a different goal (\"check signs only\") catches errors a first pass is blind to."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why does the blank screen in the flicker test make changes so hard to find?", options: ["It hides the motion signal that would normally grab attention", "It makes the pictures blurry", "It reduces how long you see each picture"], answer: 0,
            why: "Without the blank, a change creates a local flicker of motion that pulls attention automatically. The blank creates motion everywhere at once." },
          { q: "In the gorilla study, viewers counting the white team missed the black gorilla more often than viewers counting the black team. Why?", options: ["Their attentional set was tuned to white, so a black object didn't match", "White uniforms are distracting", "The black team passed more"], answer: 0,
            why: "Attentional set: features you're tuned to get through; mismatching ones get filtered." },
          { q: "Which fix works best against inattentional blindness in a hospital?", options: ["A checklist that forces a second look with a different goal", "Telling doctors about the gorilla study", "Asking doctors to concentrate harder"], answer: 0,
            why: "Knowing about blindness doesn't cure it (Monkey Business Illusion). Procedures that change the search goal do." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "A juror says: \"The witness was right there and looked at the scene, so they must have seen what happened.\" Using inattentional blindness research, explain what's wrong with that reasoning.",
          focus: "looking isn't attending; ~50% missed the gorilla; radiologists looked at it (eye tracking) and still missed it; attentional set; Chabris 2011 fight study (35% at night); the brain keeps a sparse picture and rebuilds the rest (ties to memory reconstruction)",
          help: ["What did eye tracking show in the radiology study?", "What was the witness attending to?"],
          min: 60,
          placeholder: "Being there and looking…",
          model: "Being there and looking isn't the same as attending. In the gorilla study about half of viewers missed a person in a gorilla suit, and in the 2013 radiology study most experts looked straight at a gorilla in a scan without reporting it. What we see in detail depends on our attentional set, what we were focused on at the time. In the Chabris fight study, only a third of runners noticed a staged fight at night. So the juror should ask what the witness was attending to, and remember that memory then fills gaps with a schema.",
          selfCheck: ["Did you separate looking from attending?", "Did you use at least one study with its numbers?", "Did you suggest what the juror should ask instead?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Change your search goal on purpose.",
          tasks: [
            "On your next exam or problem set, do a second pass with ONE narrow goal (\"only signs\" or \"only units\"). Count what the first pass missed.",
            "Watch a movie scene twice: first for the story, then only for continuity errors (a glass, a sleeve). How many did you miss the first time?",
            "Ask a family member to change one thing in a room while you're out. How long does it take you to find it?"
          ],
          noteLabel: "What did you miss? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 3
    {
      id: "a3", unit: "u2", title: "You can't not read", subtitle: "The Stroop effect, automatic processes, and the bilingual advantage that faded",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ TRY IT",
          hook: "Say the INK color, not the word: <b style=\"color:#2f7d4f\">RED</b> · <b style=\"color:#2f45a8\">YELLOW</b> · <b style=\"color:#c0392b\">GREEN</b>. Feel the snag? Reading happened even though you didn't want it to.",
          intro: "Some processes are <b>automatic</b>: fast, effortless, and hard to stop. Others are <b>controlled</b>: slow, effortful, and flexible. The Stroop task pits one against the other.",
          cards: [
            { h: "Stroop, 1935", t: "John Ridley Stroop had people name ink colors. When the words named conflicting colors, naming took about <b>74% longer</b> (110 s vs 63 s for 100 items).", ex: "One of the most replicated effects in psychology." },
            { h: "Asymmetry", t: "Reading the <i>word</i> while ignoring the ink barely slowed at all. Reading is so practiced it wins; color naming is slower and loses the race.", ex: "Practice decides which process is automatic." },
            { h: "Automatic vs controlled", t: "Shiffrin & Schneider (1977) showed that with thousands of consistent trials, a search task becomes automatic: fast, parallel, and hard to ignore.", ex: "Driving a familiar route, typing, reading your first language." },
            { h: "Automatic isn't always good", t: "Once automatic, a habit runs even when it's wrong for the moment. Stroop is the lab version of saying \"thanks, you too\" when a waiter says \"enjoy your meal\".", ex: "Or typing your old password." }
          ],
          connection: "<b>Spanish</b>: for a heritage speaker, which language reads automatically depends on years of practice in each; the Lab lets you test both. <b>Coding</b>: syntax becomes automatic with practice, which is why beginners read code slowly, word by word.",
          check: { q: "Why does naming the ink of <b style=\"color:#2f45a8\">RED</b> take longer than naming the ink of <b style=\"color:#2f45a8\">XXXX</b>?", options: ["Reading \"RED\" happens automatically and competes with saying \"blue\"", "The word is longer", "Blue ink is harder to see"], answer: 0,
            hint: "What does your brain do with a word, whether you want it to or not?",
            why: "The word is read automatically and activates \"red\", which conflicts with the response \"blue\". Control has to override it, and that takes time." }
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "stroop",
          intro: "Tap the <b>ink color</b>, as fast as you can while staying accurate. 24 trials. Then try it in Spanish and compare the interference in each language.",
          after: "<b>Linguistics</b>: if Spanish interferes less for you, that's a measure of which language your reading runs on automatically. <b>Coding</b>: reaction times are measured with performance.now(), a clock accurate to a fraction of a millisecond." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "A 1935 dissertation that became a workhorse",
          paras: [
            "John Ridley Stroop ran his experiments for his doctoral dissertation at George Peabody College in Nashville. In the key condition, people named the ink colors of 100 color words printed in conflicting inks. It took them about 110 seconds, versus 63 seconds to name the colors of solid squares. Reading those same words aloud, ignoring the ink, cost almost nothing.",
            "Stroop himself barely followed up; he became a Bible teacher and wrote religious books. But the task became one of the most used in all of psychology. A 1991 review by Colin MacLeod counted roughly 700 studies, and the effect replicates almost everywhere it's tried. It's used to measure [[inhibitory control|the ability to stop a strong automatic response]] in children, aging adults, and people with ADHD or brain injury.",
            "The modern explanation is a race plus a conflict monitor. Word reading and color naming both start; reading is faster and stronger because of years of practice, so it activates a competing answer. A system in the frontal lobes, especially the anterior cingulate cortex, notices the conflict and boosts the color-naming goal. On the trial after a conflict, interference is smaller, a sign that control was turned up.",
            "For bilinguals there's a neat twist. When a Spanish–English bilingual names ink colors of words in their <i>other</i> language, interference is usually smaller than in the same language, but not zero. Both languages are read automatically; the stronger one interferes more. Your Lab results are a small, personal version of these studies."
          ],
          connection: "<b>Linguistics</b>: automatic reading means word recognition happens below choice, the same process that makes false friends (<i>embarazada</i>) so hard to override. <b>Cognition Lab idea 2</b>: inhibitory control and working memory draw on overlapping frontal systems."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Do bilinguals have better control? The rise and fade of an idea",
          paras: [
            "If bilinguals constantly suppress one language to use the other, maybe that's a workout for control in general. In 2004 Ellen Bialystok and colleagues reported that bilinguals were faster on the [[Simon task|a conflict task where you respond to a stimulus's color while ignoring its left or right position]], especially older adults. Later work suggested bilingualism might delay dementia symptoms by a few years. The \"bilingual advantage\" became a popular headline.",
            "Then the replications came. In 2013 Kenneth Paap and Zachary Greenberg tested large groups on several control tasks and found no consistent advantage. In 2015 Angela de Bruin and colleagues looked at which conference studies got published: studies supporting an advantage were published roughly twice as often as studies that didn't find one. That's [[publication bias|positive results getting published more often than null results, which skews the literature]].",
            "A 2018 meta-analysis by Minna Lehtonen and colleagues pooled over 150 studies. After correcting for publication bias, the advantage on executive function tasks was close to zero. Defenders reply that bilingualism varies hugely (when you learned, how often you switch, in what settings), and that averaging across all bilinguals hides real effects in some groups. That argument is still going.",
            "None of this touches the real benefits of speaking two languages: family, culture, reading, work, and thinking across two systems. The debate is narrow: whether switching languages trains a <i>general</i> control skill. It looks like the same story as brain training in Unit 1: skills transfer near, rarely far."
          ],
          connection: "<b>Cognition Lab idea 2</b>: the brain-training bust is the same pattern, near transfer but not far. <b>Spanish</b>: your heritage Spanish is valuable for what it does, not for a lab score. <b>Logic</b>: publication bias is a sampling problem: a conclusion drawn from a non-random sample of studies."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why does reading the word interfere with naming the ink, but not the other way around?", options: ["Reading is more practiced, so it's faster and automatic", "Words are bigger than colors", "Color naming uses a different eye"], answer: 0,
            why: "Practice made reading automatic. Color naming is slower and loses the race." },
          { q: "What did de Bruin and colleagues (2015) find about bilingual advantage studies?", options: ["Studies finding an advantage were more likely to be published", "All studies found an advantage", "Bilinguals were worse on control tasks"], answer: 0,
            why: "Studies supporting an advantage were published about twice as often as null ones: publication bias." },
          { q: "A beginner coder reads code slowly, token by token, and an expert reads it at a glance. In Stroop terms, what changed?", options: ["Practice made reading code automatic for the expert", "The expert has better eyesight", "The expert skips reading entirely"], answer: 0,
            why: "Consistent practice turns controlled processing into automatic processing (Shiffrin & Schneider)." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain the Stroop effect to someone who's never heard of it, then say what the bilingual advantage debate shows about how to read a popular science headline.",
          focus: "automatic reading vs controlled color naming; conflict and the time to override; asymmetry from practice; bilingual advantage: early positive findings, failed replications (Paap & Greenberg), publication bias (de Bruin et al.: positive studies published about twice as often), meta-analysis near zero; lesson: wait for replications and check for bias",
          help: ["Why can't you stop reading the word?", "What made the early bilingual results look stronger than they were?"],
          min: 70,
          placeholder: "When you see a color word…",
          model: "When you see a color word, you read it automatically, because years of practice made reading fast and hard to stop. If the ink is a different color, the word's meaning competes with the answer you're trying to give, and it takes extra time to override it: that's the Stroop effect. The bilingual advantage story shows how headlines can outrun evidence. Early studies suggested bilinguals had better control, but larger studies didn't replicate it, and positive studies were about twice as likely to be published. After correcting for that bias, the effect is near zero. A single exciting study is a starting point, not a conclusion.",
          selfCheck: ["Did you explain why reading is automatic?", "Did you name publication bias?", "Did you draw a general lesson about headlines?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Find your automatic habits.",
          tasks: [
            "Run the Lab in English and in Spanish. Which language interferes more? Does that match which one you read more often?",
            "Notice one automatic habit this week that fired at the wrong time (a phrase, a keystroke, a turn on a familiar route). What practice built it?",
            "Find one health or science headline this week. Search whether it's been replicated, or whether it comes from a single study."
          ],
          noteLabel: "Your Stroop numbers or habits (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 4
    {
      id: "a4", unit: "u2", title: "The switch cost", subtitle: "Why multitasking is really fast switching, and what phones do to driving",
      steps: [
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Strayer, Drews & Crouch, 2006.</b> In a driving simulator, people drove while talking on a cell phone, while legally drunk (0.08% blood alcohol), or with neither. How did phone drivers compare with drunk drivers?",
          options: ["Phone drivers were clearly safer", "Phone drivers were about as impaired, in different ways", "Hands-free phones removed the impairment"],
          answer: 1,
          hint: "The problem isn't your hands. What else does a conversation use?",
          why: "Phone drivers braked more slowly and were slower to recover speed; drunk drivers drove more aggressively. Overall impairment was comparable, and <b>hands-free phones were just as bad</b>: the cost is attention, not hands."
        },
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ TRY IT",
          hook: "Count from 1 to 10 out loud, then say A to J. Easy. Now alternate: 1, A, 2, B, 3, C… It's slower and full of stumbles, though it's the same 20 items. The extra time is the cost of switching.",
          intro: "What feels like doing two things at once is usually <b>switching back and forth</b>, quickly. Every switch has a cost.",
          cards: [
            { h: "Switch cost", t: "Responding is slower and less accurate on a trial where the task changes than when it repeats, even with the same stimuli.", ex: "Jersild first measured it in 1927." },
            { h: "Reconfiguration", t: "Each task needs its own \"settings\": what to look at, what rule to apply, which response goes with what. Switching means loading new settings.", ex: "Like changing tools on a workbench." },
            { h: "The residual cost", t: "Rogers & Monsell (1995) gave people time to prepare. The cost shrank but <b>never disappeared</b>. Part of reconfiguring only happens once the next stimulus arrives.", ex: "You can't fully pre-switch." },
            { h: "Not your hands", t: "Talking on a phone while driving competes for attention, not just hands. Hands-free conversation impairs driving about as much as hand-held.", ex: "Strayer & Johnston, 2001." }
          ],
          connection: "<b>Coding</b>: an operating system switching between programs pays a \"context switch\" cost to save and load state, the machine version of this. <b>Mode Lab</b>: the state vector is everything you need to pick up where you left off.",
          check: { q: "Rogers & Monsell gave people over a second to prepare for a switch. What happened to the switch cost?", options: ["It shrank but didn't disappear", "It disappeared completely", "It got bigger"], answer: 0,
            hint: "Can you load all the new settings before the new task actually starts?",
            why: "Preparation helps, but a residual cost remains: part of the reconfiguration only happens when the next stimulus arrives." }
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "switch",
          intro: "A digit appears with a task above it: <b>odd or even?</b> or <b>low or high</b> (below or above 5)? The task changes every two trials, so you'll get repeats and switches. 32 trials; the lab compares your times.",
          after: "<b>Coding</b>: the task sequence follows an AABB pattern, built with a loop and the remainder operator (i % 4 < 2). Code Lab idea 2." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Driving while talking: the hands-free myth",
          paras: [
            "In 2001 David Strayer and William Johnston at the University of Utah had people do a simulated driving task: track a moving target and press a brake button when a red light flashed. Some listened to the radio, some talked on a phone (hand-held or hands-free), some did nothing extra.",
            "Radio listening didn't hurt. Phone conversation <b>doubled</b> the rate of missed red lights and slowed reactions to the ones they caught, and hands-free phones were just as bad as hand-held. The cost came from the [[conversation|a task that needs language comprehension, planning what to say, and turn-taking, all controlled processes]], not the device.",
            "Why is a phone worse than talking to a passenger? Later studies (Drews, Pasupathi & Strayer, 2008) found passengers adjust: they stop talking when traffic gets heavy and even point out hazards. The person on the phone can't see the road, so the conversation never yields.",
            "Their 2006 simulator study compared phone drivers with drivers at 0.08% blood alcohol. Phone drivers were slower to brake and had more rear-end collisions; drunk drivers tailgated and braked harder. Overall the impairments were comparable. Many places now ban hand-held phones while driving, but the research says hands-free doesn't fix the core problem."
          ],
          connection: "<b>Law</b>: most phone-driving laws target hands, while the research points to attention. <b>Cognition Lab idea 2</b>: a conversation fills the workbench, leaving less for spotting hazards (and load theory says that raises distractibility)."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Are heavy multitaskers worse at everything? (And does your phone drain your brain?)",
          paras: [
            "In 2009 Eyal Ophir, Clifford Nass and Anthony Wagner at Stanford compared heavy and light \"media multitaskers\" (people who use many media at once). Surprisingly, heavy multitaskers were <i>worse</i> at filtering distractors and even worse at task switching, the very thing they practiced. The study got enormous press: multitasking might be training people to be distractible.",
            "Later work complicated it. Some replications found smaller effects, some found none. A 2017 meta-analysis by Wisnu Wiradhany and Mark Nieuwenstein found a small overall effect, and a 2018 review by Melina Uncapher and Wagner (an author of the original) concluded the evidence was mixed. It's also correlational: distractible people may <i>choose</i> to multitask, rather than multitasking causing distractibility.",
            "A similar arc followed a 2017 study by Adrian Ward and colleagues titled \"Brain Drain\": the mere presence of your phone on the desk seemed to reduce working memory capacity. Several replication attempts since 2020 found weak or no effect. The idea is plausible, but the strong version isn't well supported.",
            "What <b>is</b> well supported: switch costs are real for nearly everyone, conversation impairs driving, and interruptions make errors more likely when you return to a task. A rare group, about 2.5% in one study (Watson & Strayer, 2010), showed almost no dual-task cost, the \"supertaskers.\" Odds are you're not one; neither is almost anyone."
          ],
          connection: "<b>Logic</b>: correlation (multitaskers are more distractible) doesn't show direction of cause. <b>Cognition Lab idea 3 (Memory)</b>: the testing effect survived replication; the brain-drain effect mostly didn't. Same field, different evidence strength."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why is a hands-free phone call while driving still dangerous?", options: ["The conversation takes attention, not just hands", "Hands-free devices are distracting to look at", "It isn't dangerous"], answer: 0,
            why: "Strayer & Johnston: hands-free and hand-held impaired driving about equally." },
          { q: "Why might a passenger conversation be safer than a phone conversation?", options: ["Passengers see the road and pause when traffic gets hard", "Passengers talk less", "Phones have worse audio"], answer: 0,
            why: "Passengers adjust the conversation to the driving demands and can even warn about hazards." },
          { q: "Heavy media multitaskers did worse on filtering tasks. What can't that study show on its own?", options: ["That multitasking caused the difference", "That there was a difference", "That the tasks measured filtering"], answer: 0,
            why: "It's correlational; distractible people might choose to multitask." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "A friend says: \"I'm great at multitasking. I study with my phone open and it doesn't affect me.\" Using switch cost research and the multitasking debate, respond honestly.",
          focus: "multitasking = fast switching; switch costs (Rogers & Monsell residual cost); errors after interruptions; supertaskers are rare (~2.5%); feeling of no cost isn't evidence; Ophir et al. is correlational and mixed in replication, so don't overclaim; a practical suggestion",
          help: ["What is actually happening when you 'multitask'?", "What part of the evidence is solid, and what part is shaky?"],
          min: 60,
          placeholder: "What feels like multitasking…",
          model: "What feels like multitasking is mostly fast switching, and every switch costs time and makes errors more likely, even when you prepare. Rogers and Monsell found a cost that never fully disappears. Only about 2.5% of people in one study showed almost no dual-task cost, so the odds are against being one. Feeling unaffected isn't evidence, because people are poor at noticing their own switch costs. To be fair, the claim that heavy multitaskers become worse at focus overall is shaky; replications were mixed and the original was correlational. But the switch costs are solid, so studying in phone-free blocks is still the better bet.",
          selfCheck: ["Did you explain switching?", "Did you separate solid evidence from shaky evidence?", "Did you suggest something concrete?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Measure your own switching.",
          tasks: [
            "Do two 25-minute study blocks this week: one with your phone in another room, one with it on the desk with notifications on. Count problems finished and errors in each.",
            "Put \"phone in another room\" study blocks into your Life Tracker as a recurring habit for a week. Did the number of blocks you actually finish change?",
            "Next drive, notice when a conversation (any kind) makes you miss something on the road."
          ],
          noteLabel: "What did you find? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 5
    {
      id: "a5", unit: "u2", title: "Wandering minds and the willpower myth", subtitle: "Mind-wandering, and the fall of ego depletion",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ CHECK IN",
          hook: "Quick: in the last minute of reading, were you thinking about this page, or something else? If you're not sure, that's the point. Minds wander constantly, and we often don't notice until later.",
          intro: "Attention isn't only pulled away by the outside world. It drifts away from the inside, and the effort to hold it has been the center of one of psychology's biggest replication failures.",
          cards: [
            { h: "Half the time", t: "Killingsworth & Gilbert (2010) pinged 2,250 people on their phones at random moments. Their minds were wandering <b>46.9%</b> of the time, and people were less happy while wandering.", ex: "\"A wandering mind is an unhappy mind.\"" },
            { h: "Zoning out", t: "While reading, people often keep moving their eyes without taking anything in, and only notice later. Schooler and colleagues call it lacking <b>meta-awareness</b>.", ex: "Reaching the bottom of a page with no idea what it said." },
            { h: "The default network", t: "A set of brain regions, the default mode network, is more active when you're not focused on a task: daydreaming, remembering, planning.", ex: "Raichle et al., 2001." },
            { h: "Ego depletion", t: "Baumeister (1998) claimed self-control is a limited resource: use it up and the next task suffers. It became famous, then failed big replications.", ex: "See The debate." }
          ],
          connection: "<b>Cognition Lab idea 1</b>: zoning out while reading is shallow processing at its worst, eyes moving, nothing encoded. <b>Spanish</b>: mind-wandering is more likely when the reading is too easy or too hard.",
          check: { q: "What's the difference between mind-wandering and zoning out, in Schooler's terms?", options: ["Zoning out is wandering without noticing (no meta-awareness)", "Zoning out happens only while driving", "They're unrelated"], answer: 0,
            hint: "Do you know it's happening while it's happening?",
            why: "Tuning out is wandering you're aware of; zoning out is wandering you don't notice until later." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Hagger et al., 2016.</b> 23 labs on several continents ran the same pre-registered ego depletion experiment with over 2,000 people. The original studies reported medium-to-large effects. What did the combined result show?",
          options: ["A medium effect, confirming ego depletion", "An effect close to zero", "A reversed effect: effort made people stronger"],
          answer: 1,
          hint: "This is in a unit about debates for a reason.",
          why: "The combined effect was <span class=\"stat\">d = 0.04</span>, essentially zero. A second, 36-lab study in 2021 (Vohs et al.) also found a tiny effect."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Radishes, cookies and a theory that ran on sugar",
          paras: [
            "In 1998 Roy Baumeister and colleagues seated hungry students in front of fresh chocolate chip cookies and a bowl of radishes. Some were told to eat only the radishes, resisting the cookies. Then everyone got a puzzle that, secretly, couldn't be solved. Radish-eaters gave up after about 8 minutes; cookie-eaters and a no-food group kept going for about 19 to 21 minutes.",
            "The interpretation: self-control draws on a limited \"strength\" like a muscle. Resisting cookies drained it, leaving less for persistence. Hundreds of follow-up studies reported similar effects, a 2010 meta-analysis estimated a medium-to-large effect, and the idea spread into self-help books and corporate training as [[ego depletion|the claim that self-control uses a limited resource that runs down with use]].",
            "A biological version followed: in 2007, Gailliot and Baumeister reported that self-control lowered blood glucose and that a sugary drink restored it. Critics pointed out that the brain's glucose use barely changes with mental effort, and that merely rinsing your mouth with sugar water (without swallowing) seemed to have similar effects, which suggests motivation or reward signals, not fuel.",
            "Then Veronika Job, Carol Dweck and Gregory Walton (2010) found that depletion effects appeared mainly in people who <i>believed</i> willpower is limited. People who believed effort could be energizing showed little or no depletion. If belief changes the effect, a simple fuel tank can't be the whole story."
          ],
          connection: "<b>Cognition Lab idea 2</b>: the working-memory training story and this one share an ending: a big claim, then large careful studies shrinking it. <b>Financial Literacy</b>: \"decision fatigue\" is often used to sell budgeting tips; the evidence behind it is weaker than its popularity."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "How hundreds of studies can point the wrong way",
          paras: [
            "The 2016 Registered Replication Report, led by Martin Hagger with Nikos Chatzisarantis, was designed to settle it. 23 labs used the same pre-registered procedure: a depleting typing task, then a test of control. Pre-registration means the methods and analysis were fixed before data came in, so nobody could tweak them afterwards. The combined effect: <b>d = 0.04</b>, near zero.",
            "How could hundreds of published studies be wrong? Three ways, all common in the 2000s: small samples (which exaggerate effects that reach significance), flexible analysis (trying several measures and reporting the one that worked), and publication bias (null results stayed in file drawers). A 2015 re-analysis by Evan Carter and colleagues, correcting for bias, found the evidence for ego depletion was much weaker than it had looked.",
            "Baumeister and others objected that the replication's task wasn't depleting enough. So in 2021 Kathleen Vohs led a 36-lab project with procedures the theory's supporters chose. Effect: tiny, about d = 0.06. Most researchers now think that if depletion exists, it's small and depends on motivation and beliefs, closer to \"I don't feel like it\" than \"I'm out of fuel.\"",
            "What replaced it? Ideas like <b>shifting priorities</b>: after effort, the value of rest or something fun rises, so you switch, much like the switch costs in idea 4. And for mind-wandering, the practical findings are steady: wandering rises when tasks are too easy or too hard, and noticing it sooner (meta-awareness) helps you return. That's a skill you can practice."
          ],
          connection: "<b>Logic</b>: pre-registration is like stating your hypothesis before the proof, so you can't rewrite the claim to fit the data. <b>Cognition Lab Unit 1</b>: the testing effect passed this kind of test; ego depletion didn't. Same field, different evidence."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why did the 2016 replication use 23 labs and pre-registration?", options: ["To get a large sample and stop flexible analysis after seeing the data", "Because one lab couldn't afford radishes", "To make the effect bigger"], answer: 0,
            why: "Large samples estimate the true effect; pre-registration blocks choosing the analysis that works." },
          { q: "Job, Dweck & Walton found depletion mostly in people who believed willpower is limited. What does that suggest?", options: ["Beliefs and motivation shape the effect, so it isn't simple fuel", "Willpower is definitely a fuel tank", "Beliefs don't matter"], answer: 0,
            why: "If a belief changes the outcome, the mechanism involves motivation, not just a depleted resource." },
          { q: "You reach the end of a page with no idea what it said. What's the best fix based on mind-wandering research?", options: ["Add retrieval checks (close the page and write one line) to raise meta-awareness and depth", "Reread it faster", "Drink sugar water"], answer: 0,
            why: "Zoning out lacks meta-awareness; built-in checks catch it sooner and force deeper processing." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Write a short paragraph for someone who says \"I ran out of willpower today, so there's no point studying tonight.\" Use the ego depletion debate honestly, and give one practical suggestion from mind-wandering research.",
          focus: "Baumeister 1998 radish study; later large pre-registered replications near zero (Hagger 2016 d = 0.04; Vohs 2021); beliefs matter (Job, Dweck & Walton); tiredness is real but 'empty tank' is weak; practical: short session with retrieval checks, meta-awareness, task matched to difficulty",
          help: ["What did the big replications find?", "What did beliefs about willpower change?"],
          min: 60,
          placeholder: "The idea that willpower runs out…",
          model: "The idea that willpower runs out like fuel came from studies like Baumeister's 1998 radish experiment, but large pre-registered replications with dozens of labs found effects close to zero. Job, Dweck and Walton found depletion mainly in people who believed willpower was limited, which suggests motivation and beliefs matter more than an empty tank. Feeling tired is real, but it doesn't mean you can't study. A better plan is a short session with built-in retrieval checks, like closing the notes and writing one line every few minutes, which keeps your mind from wandering without you noticing.",
          selfCheck: ["Did you describe the original claim and the replications?", "Did you avoid saying tiredness isn't real?", "Did you give a concrete plan?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Catch your own mind-wandering.",
          tasks: [
            "During one reading session, set a gentle timer every 5 minutes. When it goes off, note: on task, wandering and knew it, or zoned out. What fraction were you on task?",
            "When you feel \"out of willpower\", try a 10-minute version of the task instead of skipping it. How often does it turn into longer?",
            "Notice when your mind wanders most: when the material is too easy, or too hard? Adjust your next session's difficulty."
          ],
          noteLabel: "Your numbers (optional)"
        }
      ]
    },

    // ================================================================ UNIT 5 · LANGUAGE IN THE MIND
    // ---------------------------------------------------------------- 1
    {
      id: "l1", unit: "u5", title: "On the tip of your tongue", subtitle: "Why you can know a word's meaning, its first letter and even its gender, and still not say it",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "You know the word. You know it starts with an S, has two syllables, and is a kind of boat. It's right there, and it won't come out. How can you know a word's first letter without knowing the word?",
          intro: "Saying a word isn't one step. The brain first finds the <b>meaning</b> (and the grammar that comes with it), then the <b>sound</b>. A tip-of-the-tongue state is the first step working and the second step stalling.",
          cards: [
            { h: "The 1966 study", t: "Brown & McNeill read people definitions of rare words (\"a small boat used in China\"). In tip-of-the-tongue states, people guessed the first letter right <b>more than half</b> the time and often knew the number of syllables.", ex: "The answer was <i>sampan</i>. Wrong guesses sounded like it: Saipan, sarong." },
            { h: "Two stages", t: "Levelt's model (1989): first a <b>lemma</b>, the word's meaning and grammar (noun, gender), then a <b>lexeme</b>, its sounds. You can have the first without the second.", ex: "Like having a file's name in the index but not its contents." },
            { h: "Gender gets through", t: "Vigliocco and colleagues (1997) found Italian speakers stuck on a word could still guess its grammatical gender well above chance.", ex: "In Spanish: knowing it's <i>la</i> something before you know what." },
            { h: "Not about sound", t: "Deaf signers get \"tip of the fingers\" states: they can recall the handshape or location of a sign but not the whole sign (Thompson, Emmorey & Gollan, 2005).", ex: "Meaning first, form second, in any language." }
          ],
          connection: "<b>Linguistics › Chapter 1 · Five levels of language</b>: a TOT state splits the levels apart. Meaning and grammar are found; sound (phonology) isn't. <b>Memory idea 3</b>: this is a retrieval failure, not a storage failure. The word is in there.",
          check: { q: "A Spanish speaker stuck on a word knows it's feminine but can't say it. Which stage worked?", options: ["The lemma stage (meaning and grammar)", "The lexeme stage (sounds)", "Neither; gender is a sound"], answer: 0,
            hint: "Gender is grammar, not sound. Which stage carries grammar?",
            why: "Grammatical gender belongs to the lemma. Getting it without the sounds is exactly the split Levelt's model predicts." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting: guess before you learn",
          q: "<b>Gollan & Acenas, 2004.</b> Spanish–English bilinguals and English monolinguals named pictures in English. Who had more tip-of-the-tongue states?",
          options: ["Monolinguals: they have fewer words to choose from", "Bilinguals: each language gets used less often", "No difference: TOTs are about age, not languages"],
          answer: 1,
          hint: "Think of word frequency. A bilingual splits their talking time between two languages.",
          why: "Bilinguals had more TOTs, even on words they knew well in both languages. The leading explanation: each word gets used less often, so it's like a rarer word. But for <b>cognates</b> (words that sound alike in both languages), the gap shrank."
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "tot",
          intro: "You'll read definitions of rare words. For each one, say whether you <b>know it</b>, it's <b>on the tip of your tongue</b>, or you <b>don't know</b>. When it's on the tip, guess the first letter and the number of syllables before you see the answer. There's an English set and a Spanish set.",
          after: "<b>Coding</b>: the lab checks your typed answer with a little edit-distance function, so one typo still counts, and strips accents, so <i>buzon</i> matches <i>buzón</i>." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Sampan, sextant, and the shape of a missing word",
          paras: [
            "In 1966 Roger Brown and David McNeill at Harvard gave students definitions of uncommon words: \"a navigational instrument used to measure the angle between a star and the horizon.\" When a student felt the word was close, they wrote down everything they could: the number of syllables, the first letter, words that sounded similar, and words that meant something similar. Then the answer was revealed (<i>sextant</i>).",
            "The students produced hundreds of tip-of-the-tongue states. Their guesses about the missing word were far better than chance. The first letter was right more than half the time, the number of syllables often matched, and the stressed syllable was often in the right place. Similar-sounding guesses (secant, sextet) were as common as similar-meaning ones (compass, astrolabe). The word was partly retrieved: its outline was available, its full form wasn't.",
            "This is why most researchers think of word production as at least two steps. William Levelt's model (1989) separates the [[lemma|a word's meaning and grammatical properties, like noun or verb, masculine or feminine]] from the [[lexeme|a word's sound form, the sequence of syllables you actually say]]. Gabriella Vigliocco's 1997 study made the case sharply: Italian speakers in TOT states could report the word's grammatical gender even when they could report nothing about its sound.",
            "TOTs are common, roughly once a week for young adults and more often with age. Deborah Burke's diary studies (1991) found older adults had more TOTs, mostly for words they hadn't used recently, and that most TOTs eventually resolve, often when the word \"pops up\" later on its own. Her explanation is a weak connection from meaning to sound, made weaker by rare use, not a memory that has been lost."
          ],
          connection: "<b>Memory idea 4</b>: retrieval strengthens a memory. Every time you say a word, the meaning-to-sound link gets stronger, which is why rare words get stuck. <b>Spanish</b>: if your Spanish TOT rate in the lab is higher, that's the frequency effect, not a gap in what you know."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Why do bilinguals get stuck more? Two explanations",
          paras: [
            "Bilinguals have more TOTs than monolinguals, and they're a little slower to name pictures, even in their stronger language. Tamar Gollan and colleagues found this in Spanish–English, Hebrew–English and other groups. The question is why, and there are two main answers.",
            "The <b>interference</b> view says both languages are active at once, so the word in the other language competes and blocks the one you want. You reach for <i>ankle</i> and <i>tobillo</i> gets in the way. This fits a lot of evidence that bilinguals can't fully switch a language off (more in idea 4).",
            "The <b>frequency-lag</b> view says it's simpler: a bilingual uses each language less than a monolingual uses their one language, so every word is a bit rarer in each language. A test case is proper names, which are the same in both languages and so get used in both. In 2005 Gollan, Bonanni and Montoya found bilinguals had <b>no extra TOTs for proper names</b>. That fits frequency lag: names get the full amount of use. It's harder to explain by competition between translations.",
            "Most researchers now think frequency explains a lot of the gap, with some competition on top. The practical point is the same either way. The bilingual \"cost\" is a slower route to rare words. It isn't a smaller vocabulary: counted across both languages, bilinguals know more words. And repeated use of a word in a language shrinks the cost."
          ],
          connection: "<b>Attention idea 3</b>: the bilingual advantage in control faded under replication. Here the bilingual cost in word retrieval holds up but is small and explained by use. <b>Logic</b>: proper names are a clever test because the two explanations predict different results for them."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "In a TOT state, you can name the word's first letter but not the word. What does that show?", options: ["Retrieval happens in stages; part of the sound form is available", "The word was never stored", "You have the sound but not the meaning"], answer: 0,
            why: "Partial sound information means the word is stored and partly retrieved, the lexeme stage only half finished." },
          { q: "Why do proper names matter in the bilingual TOT debate?", options: ["They're used in both languages, so frequency lag predicts no extra TOTs for them", "They're harder to remember for everyone", "They have no meaning"], answer: 0,
            why: "Names are shared across languages, so they get full use. No bilingual disadvantage for names supports frequency lag." },
          { q: "Older adults have more TOTs. Burke's explanation is that:", options: ["Links from meaning to sound weaken, especially for words not used recently", "Older adults know fewer words", "Older adults stop paying attention"], answer: 0,
            why: "Older adults usually know more words. The bottleneck is the meaning-to-sound connection, made weaker by rare use." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain what a tip-of-the-tongue state shows about how the brain produces words. Then explain why a bilingual might have them more often, and why that doesn't mean they know fewer words.",
          focus: "two stages: meaning/grammar (lemma) then sound (lexeme); Brown & McNeill partial info (first letter >50%, syllables); gender known without sound (Vigliocco); bilinguals more TOTs; frequency lag: each language used less; proper names show no bilingual cost; total vocabulary across languages is larger",
          help: ["What can you know about the word while it's stuck?", "What changes for a bilingual about how often each word is used?"],
          min: 70,
          placeholder: "When a word is on the tip of your tongue…",
          model: "When a word is on the tip of your tongue, you've found its meaning but not its full sound. Brown and McNeill showed people often know the first letter and the number of syllables, and Italian speakers can even name the word's gender. That suggests speaking happens in stages: meaning and grammar first, then sound. Bilinguals have more TOTs, likely because each language gets used less, so each word is effectively rarer. Proper names, used in both languages, show no extra TOTs. So the cost is a slower path to rare words, not a smaller vocabulary; counted across both languages, bilinguals know more words.",
          selfCheck: ["Did you name both stages?", "Did you use at least one piece of evidence for partial retrieval?", "Did you explain frequency lag and the proper-names test?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Catch your own TOTs.",
          tasks: [
            "Keep a TOT log this week. Each time a word gets stuck, write what you knew (first letter? syllables? Spanish or English?) and whether it came back later.",
            "When a Spanish word gets stuck, look it up within a minute, then use it in a sentence that day. Long failed searches can make the same word get stuck again; a quick fix plus use strengthens the link.",
            "Run the lab's Spanish set, then pick the words you got stuck on and use each one in a short paragraph (Spanish Essays)."
          ],
          noteLabel: "Your TOT log (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 2
    {
      id: "l2", unit: "u5", title: "What your eyes do when you read", subtitle: "Fixations, the jumbled-letters meme, and why Spanish is easier to learn to read",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ MEME",
          hook: "Aoccdrnig to a rscheearch at Cmabrigde Uinervtisy, it deosn't mttaer in waht oredr the ltteers in a wrod are. You probably read that fine. But no such Cambridge study exists, and the claim is only half true.",
          intro: "Reading feels like a smooth glide. It's really a series of <b>jumps and stops</b>, and you only see sharp detail in a tiny window around where your eyes land.",
          cards: [
            { h: "Jumps and stops", t: "Your eyes stop (<b>fixate</b>) for about 200–250 ms, then jump (<b>saccade</b>) about 7–9 letters. You're basically blind during the jump.", ex: "About 4 stops per second." },
            { h: "A small window", t: "McConkie & Rayner (1975) changed the text outside a moving window around each fixation. English readers used only about 3–4 letters to the left and 14–15 to the right.", ex: "For Hebrew readers, who read right to left, the window flips." },
            { h: "Skips and backtracks", t: "Readers skip about a third of words, mostly short ones like <i>the</i>, and jump back (<b>regress</b>) on about 10–15% of fixations.", ex: "The backtracks matter. See the lab and the study." },
            { h: "Spelling and sound", t: "Spanish spelling maps onto sound almost one-to-one; English doesn't (<i>though, through, tough</i>). Seymour and colleagues (2003) found children reading Spanish read <b>over 90%</b> of simple words correctly after one year of school; English-speaking children read about a third.", ex: "Same brains, different writing systems." }
          ],
          connection: "<b>Spanish</b>: transparent spelling is why you can read Spanish aloud correctly even when a word is new to you. Writing is the hard direction (b/v, h, accents). <b>Attention idea 2</b>: the sharp window is another case of seeing detail only where attention is.",
          check: { q: "Why can English readers often skip <i>the</i> without missing it?", options: ["They can see it in the window to the right of the current fixation", "They don't read short words at all", "Short words are stored in a separate memory"], answer: 0,
            hint: "The window extends about 14–15 letters to the right.",
            why: "Short, common words get recognized from the preview to the right, so the eyes jump past them." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Rayner and colleagues, 2006.</b> People read sentences with two adjacent letters swapped in longer words: in the middle (probelm), at the end (problme), or at the start (rpoblem). Which slowed reading most?",
          options: ["Middle swaps", "End swaps", "Start swaps"],
          answer: 2,
          hint: "Where do your eyes usually land in a word, and which letters are most useful for guessing it?",
          why: "Reading slowed about <span class=\"stat\">11%</span> for middle swaps, <span class=\"stat\">26%</span> for end swaps and <span class=\"stat\">36%</span> for start swaps. The meme is half right: middle letters matter less, but jumbling still costs time."
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "jumble",
          intro: "Three short passages: one normal, one with letters swapped in the middle of words, one with letters swapped at the start. Read each at your normal pace, tap <b>Done</b>, then answer one true-or-false question. The lab compares your reading speeds.",
          after: "<b>Coding</b>: the swaps are made by a function that walks each word and exchanges two neighboring letters, the same move as one step of a sort (Code Lab)." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "The meme, the real study, and the moving window",
          paras: [
            "The jumbled-letters text spread by email in 2003, credited to an unnamed researcher at Cambridge. There was no such study. Matt Davis, a cognitive scientist who actually worked in Cambridge, traced the idea back to a 1976 thesis by Graham Rawlinson at Nottingham, and pointed out that the meme's examples were chosen to be easy: short words, swaps that keep the sounds, and a predictable sentence.",
            "In 2006 Keith Rayner, Sarah White, Rebecca Johnson and Simon Liversedge tested it properly with eye tracking. Swapping two letters inside a word slowed reading by about 11%; at the end, about 26%; at the start, about 36%. Readers can cope, but it costs, and the first letters cost most because the eyes use them to identify the word, often from the preview before even landing on it.",
            "That preview comes from the [[perceptual span|the region around a fixation from which a reader gets useful letter information]]. McConkie and Rayner's 1975 moving-window method, a computer that changes the text away from wherever your eyes point, showed English readers use about 15 letters to the right but only 3–4 to the left. Pollatsek and colleagues (1981) found the window reverses for Hebrew. The span is set by reading direction, not by the eye.",
            "One more piece explains speed-reading apps. Elizabeth Schotter, Randy Tran and Rayner (2014) blocked readers from getting anything useful when they looked back. Comprehension dropped, especially for confusing sentences. Apps that flash one word at a time remove backtracking entirely. A 2016 review led by Rayner concluded that speed reading trades understanding for speed: there's no trick that gets both."
          ],
          connection: "<b>Memory idea 4</b>: speed reading feels productive, like rereading, but fluency isn't understanding. <b>Diff Eq exams</b>: regressions are your eyes checking. Slowing down on a dense line is the reading system working, not failing."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "The reading wars: sounds first, or meaning first?",
          paras: [
            "For decades, US schools argued over how to teach reading. <b>Phonics</b> teaches children to map letters to sounds and blend them. <b>Whole language</b> said children learn to read naturally from rich books, guessing words from context and pictures, like learning to talk.",
            "The research mostly sided with phonics. The US National Reading Panel (2000) found systematic phonics teaching helped beginning readers, especially those at risk. Brain imaging shows that skilled readers build a region in the left hemisphere that specializes in written words, sometimes called the [[visual word form area|a patch of left-hemisphere cortex that responds strongly to written words in a script you know]], and it develops as children learn letter-sound mappings.",
            "Even so, a popular method called <b>three-cueing</b> kept teaching children to guess unknown words from pictures and context. In 2022 the podcast <i>Sold a Story</i> by Emily Hanford traced how widely it spread, and many states have since passed \"science of reading\" laws. Critics of the phonics-only side argue that phonics is necessary but not enough: vocabulary, background knowledge and lots of reading build comprehension, and early gains in decoding don't automatically become strong comprehension.",
            "Spanish adds a twist. Because Spanish spelling is transparent, children learn to decode quickly almost no matter how they're taught, so the reading wars matter less there. In English the spelling is deep, so explicit phonics matters more. The best current answer is both, in order: decoding first, then meaning. That's the opposite of the order that works for most of your math, which is a good reminder that \"meaning first\" depends on what the skill is."
          ],
          connection: "<b>Spanish</b>: as a heritage speaker, your Spanish reading can grow fast, because decoding is easy and you already have spoken vocabulary. Writing (accents, b/v) is where to focus. <b>Logic</b>: \"it worked for talking, so it works for reading\" is a weak analogy. Speech is ancient; writing is a recent invention that the brain has to be taught."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Why did swapping the first two letters slow reading most?", options: ["Readers use the first letters to identify words, even before landing on them", "First letters are always vowels", "The eyes start at the end of words"], answer: 0,
            why: "First letters are seen in the preview and anchor word recognition, so swapping them hurts most (36% slower)." },
          { q: "A speed-reading app flashes one word at a time at 600 words per minute. What does the research predict?", options: ["Lower comprehension, partly because you can't look back", "Same comprehension, twice as fast", "Better comprehension, because there are no distractions"], answer: 0,
            why: "Blocking regressions lowers comprehension (Schotter, Tran & Rayner, 2014). Speed trades against understanding." },
          { q: "Why do Spanish-speaking children learn to decode faster than English-speaking children?", options: ["Spanish spelling maps letters to sounds almost one-to-one", "Spanish words are shorter", "Spanish schools start earlier"], answer: 0,
            why: "Transparent orthography: once you know the rules, you can sound out nearly any word (Seymour et al., 2003)." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "A friend shares the jumbled-letters meme and says it proves the brain doesn't care about letter order. Using the 2006 study and what you know about eye movements, explain what's true and what isn't.",
          focus: "no Cambridge study (Rawlinson 1976; examples chosen to be easy); Rayner 2006: middle 11%, end 26%, start 36% slower; first letters anchor recognition and preview; perceptual span ~15 letters right; reading still works but costs time; general lesson about memes",
          help: ["What did the real study measure, and what did it find?", "Why do the first letters matter so much?"],
          min: 60,
          placeholder: "The meme is half right…",
          model: "The meme is half right. There was no Cambridge study, and the examples were chosen to be easy. When Rayner and colleagues tested it in 2006, readers could still read jumbled words, but it cost them: about 11% slower for middle swaps, 26% for end swaps and 36% for start swaps. The first letters matter most because the eyes use them to identify a word, often from the preview before landing on it. So the brain does care about order, just less in the middle. A meme that feels true when you read it isn't the same as a study.",
          selfCheck: ["Did you say what's true and what isn't?", "Did you give the three numbers?", "Did you explain why first letters matter?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Read with your eyes in mind.",
          tasks: [
            "On your next dense textbook page, let yourself look back whenever a sentence feels unclear. Count how often you do it. Those backtracks are comprehension at work.",
            "Read a Spanish news paragraph aloud. Notice how rarely you mispronounce new words. Then write three of its sentences from memory and check your accents.",
            "Run the lab twice: once now, once after a week of daily reading. Did your normal reading speed change?"
          ],
          noteLabel: "What did you notice? (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 3
    {
      id: "l3", unit: "u5", title: "Garden paths", subtitle: "How you build a sentence one word at a time, and whether your brain predicts the next word",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ TRY IT",
          hook: "Read this once: <b>The horse raced past the barn fell.</b> Most people hit \"fell\" and feel the sentence break. It's grammatical. (Hint: \"The horse <i>that was</i> raced past the barn fell.\")",
          intro: "You don't wait for the end of a sentence to understand it. You build the structure <b>word by word</b>, committing to a guess as you go. When the guess is wrong, you've been led down a <b>garden path</b>.",
          cards: [
            { h: "Incremental", t: "Readers and listeners interpret each word as it arrives. Eye tracking shows readers slow down and look back the moment a sentence stops fitting.", ex: "Bever (1970) made the horse sentence famous." },
            { h: "Simplest first?", t: "Frazier's garden-path model: the parser first builds the simplest structure, using grammar alone, and fixes it only if it fails.", ex: "\"Raced\" is read as the main verb because that's simpler." },
            { h: "Or everything at once?", t: "Constraint-based models: the brain weighs grammar, word meaning and context together. \"The <i>evidence</i> examined by the lawyer…\" causes little trouble, because evidence can't examine anything.", ex: "Trueswell, Tanenhaus & Garnsey, 1994." },
            { h: "The brain's surprise signal", t: "Kutas & Hillyard (1980) recorded brain waves while people read \"He spread the warm bread with <i>socks</i>.\" Unexpected words produced a bigger negative wave about 400 ms later, the <b>N400</b>.", ex: "A measurable signal for \"that didn't fit\"." }
          ],
          connection: "<b>Linguistics › Chapter 1</b>: syntax is a level you build in real time, not a diagram you draw afterward. <b>Coding</b>: a parser in a compiler reads tokens left to right and builds a tree, much like this. Unlike you, it backtracks with no confusion.",
          check: { q: "Why is \"The evidence examined by the lawyer was unreliable\" easier than \"The defendant examined by the lawyer was unreliable\"?", options: ["Evidence can't examine anything, so meaning rules out the wrong structure early", "It's shorter", "The grammar is different"], answer: 0,
            hint: "Which subject could plausibly be doing the examining?",
            why: "Meaning steers the parse right away, which supports constraint-based models: the brain uses more than grammar from the start." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Christianson and colleagues, 2001.</b> People read \"While the man hunted the deer ran into the woods\" and then answered: \"Did the man hunt the deer?\" What did many say?",
          options: ["No: once they reparsed, the first reading was gone", "Yes: the wrong first reading lingered", "They couldn't answer"],
          answer: 1,
          hint: "Reparsing fixes what the deer is doing. Does it fully erase what you first thought the man did?",
          why: "Many said <b>yes</b>, even though in the correct reading the man hunted nothing in particular. Fernanda Ferreira called this <b>good-enough processing</b>: we often settle for an interpretation that's roughly right, and the first guess doesn't fully go away."
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "garden",
          intro: "<b>Self-paced reading</b>, the classic method. A sentence is hidden behind dashes; each tap or Space reveals the next word and hides the last one. Read naturally. After each sentence, say whether it made sense. 8 sentences; half are garden paths.",
          after: "<b>Coding</b>: the lab records a timestamp at every tap and subtracts, so each word gets its own reading time. Researchers use exactly this method in studies with hundreds of people." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Put the apple on the towel in the box",
          paras: [
            "For years the garden-path model and constraint-based models argued about timing. Does context help only after the parser has already chosen a structure, or right from the start? In 1995 Michael Tanenhaus and colleagues found a way to watch it happen. They tracked people's eyes as they followed spoken instructions while looking at real objects on a table.",
            "The instruction was \"Put the apple on the towel in the box.\" When the table had one apple (on a towel), an empty towel and a box, people heard \"on the towel\" as the destination and looked at the <b>empty towel</b>, a garden path. When the table had <b>two</b> apples, one on a towel and one on a napkin, \"on the towel\" was needed to say <i>which</i> apple, and people rarely looked at the empty towel.",
            "The scene changed the parse within a few hundred milliseconds of hearing the words. Grammar alone couldn't explain it; the [[visual world paradigm|tracking where listeners look among real objects while they hear speech, to see interpretation as it happens]] showed context working immediately. This was strong evidence for constraint-based models, and the method is now used for children, second-language learners and bilinguals.",
            "Christianson, Ferreira and colleagues then showed that even after repair, people don't always fully let go of the first parse. Their readers still often believed the man hunted the deer. Ferreira's idea of [[good-enough processing|building an interpretation that's sufficient for the moment rather than a complete, exact parse]] suggests listening is usually shallow by default, a lot like the levels of processing in Memory idea 1."
          ],
          connection: "<b>Memory idea 1</b>: good-enough processing is shallow encoding for sentences. <b>Attention idea 1</b>: in load terms, a busy listener settles for \"good enough\" more often. <b>Spanish</b>: try the visual world idea on yourself. Which word tells you where a Spanish sentence is going?"
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Does your brain predict the next word? A failed replication, and a Spanish twist",
          paras: [
            "In 2005 Katherine DeLong, Thomas Urbach and Marta Kutas published a famous study. People read sentences like \"The day was breezy so the boy went outside to fly…\" followed by <i>a kite</i> or <i>an airplane</i>. The N400 was larger for the unexpected <i>an</i>, before the noun even appeared. That suggested readers predict the exact upcoming word, sound and all, since <i>an</i> only fits a noun starting with a vowel.",
            "In 2018 Mante Nieuwland and colleagues tried to replicate it across <b>9 labs</b> with over 300 participants, using pre-registered analysis. The effect on the <b>noun</b> replicated clearly: unexpected nouns produced bigger N400s. The effect on the <b>article</b>, the evidence of prediction, did not reliably appear. A small effect may exist, but the original was much stronger than the replication.",
            "Spanish offers a cleaner test, because articles carry gender. In 2004 Nicole Wicha, Eva Moreno and Kutas had Spanish speakers read sentences where a picture or word was highly expected, preceded by <i>el</i> or <i>la</i>. When the article's gender didn't match the expected noun, brain responses changed at the article. Spanish gender gives the brain a strong, early clue, and several later studies with gender found prediction effects.",
            "Most researchers now think prediction is real but flexible. People predict meaning and broad features more reliably than exact sounds, and they predict more when the language gives useful clues, like Spanish gender, or when they have time and attention to spare. The English <i>a/an</i> result was probably too strong a claim from one study, the same lesson as ego depletion in Attention idea 5."
          ],
          connection: "<b>Linguistics › Chapter 2 · Mood and the subjunctive</b>: a trigger like <i>quiero que…</i> lets a Spanish listener predict the subjunctive before the verb arrives. <b>Attention idea 5</b>: another big claim shrunk by a multi-lab, pre-registered replication."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "In the apple study, why did two apples on the table remove the garden path?", options: ["\"On the towel\" was needed to pick which apple, so it was read as describing the apple", "People stopped listening", "Two apples made the sentence shorter"], answer: 0,
            why: "Context changed the parse within a fraction of a second, evidence that the brain uses context immediately." },
          { q: "What did the 2018 nine-lab replication find?", options: ["The noun effect replicated; the article (a/an) prediction effect did not reliably appear", "Nothing replicated", "Both effects were bigger than before"], answer: 0,
            why: "Nouns: yes. Articles: not reliably. Prediction of exact word forms is weaker than first claimed." },
          { q: "Why is Spanish a good language for testing prediction?", options: ["Articles carry gender, an early clue to the coming noun", "Spanish has no articles", "Spanish words are more predictable"], answer: 0,
            why: "El/la narrow down the noun before it appears, so prediction can show up at the article." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Explain what garden-path sentences reveal about how we understand language, and what the prediction debate shows about how strong our predictions are.",
          focus: "incremental parsing; garden path = early commitment then repair; context used immediately (apple/towel, evidence vs defendant); good-enough processing (hunted the deer); DeLong 2005 a/an vs Nieuwland 2018 nine labs: noun yes, article not reliable; Spanish gender (Wicha 2004) gives clues; prediction real but flexible",
          help: ["What does the stumble at 'fell' tell you about when you build structure?", "What survived the replication, and what didn't?"],
          min: 70,
          placeholder: "Garden-path sentences show…",
          model: "Garden-path sentences show that we build a sentence's structure word by word instead of waiting for the end. We commit early, and when a word doesn't fit, like 'fell' in the horse sentence, we have to go back and repair. Context steers this from the start: in the apple study, a second apple on the table removed the garden path within a fraction of a second. Even after repair, the first guess can linger. On prediction, a 2005 study suggested we predict exact words, but a nine-lab replication found the article effect didn't hold up, though the noun effect did. Prediction looks real but flexible, stronger when the language gives clues like Spanish gender.",
          selfCheck: ["Did you explain incremental parsing?", "Did you use the apple study or the hunter sentence?", "Did you say what replicated and what didn't?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Notice your own parser.",
          tasks: [
            "Collect a real garden path this week: a headline or sign that you misread at first (\"Squad helps dog bite victim\"). Write down your first reading and the right one.",
            "When you write an essay, reread it looking only for sentences a reader could parse wrong. Adding a comma (\"While the man hunted, the deer…\") is often the fix.",
            "Listen to a Spanish speaker and notice where <i>el/la</i> or a subjunctive trigger lets you guess what comes next."
          ],
          noteLabel: "Your garden paths (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 4
    {
      id: "l4", unit: "u5", title: "Two languages, one brain", subtitle: "Why both languages are always on, what code-switching really costs, and what a heritage speaker knows",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "You read the English word <b>pie</b>. Somewhere, below awareness, your brain may also have thought of a foot. Bilinguals reading in one language still activate the other, even when nothing calls for it.",
          intro: "A bilingual brain doesn't have two separate dictionaries with a switch. Both languages are <b>active at the same time</b>, and speaking one means managing the other.",
          cards: [
            { h: "Always on", t: "Words that look alike in two languages get processed in both. False friends like <i>pie</i>, <i>red</i> (net) and <i>once</i> (eleven) can slow bilinguals down even in a one-language task.", ex: "Called non-selective access." },
            { h: "Cognates help", t: "Words that share form and meaning, like <i>hospital</i> or <i>chocolate</i>, are recognized and named faster by bilinguals (Costa, Caramazza & Sebastián-Gallés, 2000).", ex: "Two languages pushing toward the same word." },
            { h: "Hidden activation", t: "Thierry & Wu (2007) had Chinese–English bilinguals judge English word pairs. Brain responses showed they were sensitive to a hidden repeated character in the Chinese translations, which they never saw.", ex: "They reported noticing nothing." },
            { h: "Code-switching has rules", t: "Shana Poplack (1980) studied Puerto Rican Spanish–English speakers in New York. Fluent switching followed grammatical rules: switches happened where both languages' word orders lined up.", ex: "Her title: \"Sometimes I'll start a sentence in Spanish y termino en español\"." }
          ],
          connection: "<b>Attention idea 3</b>: your Stroop results in English and Spanish measured this. Both languages read automatically. <b>Memory idea 3</b>: cognates are like linked memories; retrieving one helps the other.",
          check: { q: "Why might a Spanish–English bilingual be slower to decide that <i>red</i> is an English word?", options: ["The Spanish meaning (net) is also activated and competes", "Red is a rare English word", "Short words are always slow"], answer: 0,
            hint: "Is the Spanish dictionary switched off while reading English?",
            why: "Non-selective access: the Spanish <i>red</i> gets activated too. With a different meaning, it competes." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Meuter & Allport, 1999.</b> Bilinguals named numbers in their first or second language, depending on a color cue. Which switch was slower?",
          options: ["Switching into the weaker second language", "Switching back into the stronger first language", "Both were the same"],
          answer: 1,
          hint: "To speak the weaker language, what do you have to do to the stronger one?",
          why: "Switching back into the <b>stronger</b> language was slower. The explanation: speaking the weaker language means strongly suppressing the stronger one, and that suppression takes time to undo. Later studies found this asymmetry isn't always there, especially in balanced bilinguals."
        },
        { type: "lab", label: "Lab", principle: "Experience before explanation", lab: "cognate",
          intro: "<b>Lexical decision</b>: is it an English word or not? Answer as fast as you can with the buttons, or F (not a word) and J (word). Some words are Spanish–English cognates (<i>animal</i>), some aren't (<i>window</i>), some are made up. 36 trials.",
          after: "<b>Linguistics</b>: cognates come from shared Latin roots, which is why so many science words (energía, molécula, ecuación) are cognates. Your ChemE vocabulary is a bilingual shortcut." },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "What a heritage speaker knows",
          paras: [
            "A <b>heritage speaker</b> grew up hearing a family language at home while living in a society that mostly speaks another. Silvina Montrul, Maria Polinsky and others have studied heritage Spanish speakers in the US for decades. A consistent picture has come out of it.",
            "Heritage speakers are often strongest where early exposure matters most: <b>pronunciation and listening</b>. Many sound native and understand everyday speech easily. Terry Au and colleagues (2002) found that even adults who had only <i>overheard</i> Spanish as children had better accents when they later learned it than other learners did. Early sound learning sticks.",
            "Where heritage grammar tends to differ from that of speakers raised in Spanish-speaking countries is in parts that need lots of input to settle. These include [[inflectional morphology|word endings that mark tense, mood, person, number or gender]], such as the subjunctive, preterite vs imperfect, and some gender agreement. Vocabulary for formal topics (school, law, science) is also often smaller, because the language was mostly used at home.",
            "Montrul's work found heritage speakers' subjunctive knowledge varied with how much Spanish they used growing up and later. That points to input, not ability. With reading and writing, heritage speakers often improve faster than other classroom learners, because the sound system and core grammar are already there to build on."
          ],
          connection: "<b>Linguistics › Chapter 2 · Mood and the subjunctive</b>: the subjunctive is a typical heritage soft spot, and it's what your Spanish pathway practices. <b>Spanish › Mistakes</b>: your patterns there are a map of where input was thinner, not of what you can't learn."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "\"Incomplete\" or just different?",
          paras: [
            "For years the standard term for heritage grammar was <b>incomplete acquisition</b>: the idea that heritage speakers stopped acquiring parts of the language when school and friends switched to English, so some structures never fully developed. Montrul's 2008 book used the term in its title, and it fit data showing heritage speakers differed from speakers raised in the country.",
            "Other researchers objected. In 2012 Diego Pascual y Cabo and Jason Rothman argued that heritage speakers may have acquired perfectly well <i>what they heard</i>. If parents had lived in the US for years, their own Spanish may have shifted, so the child learned that variety completely. Calling it incomplete compares heritage speakers to a standard they were never exposed to.",
            "In 2018 Tanja Kupisch and Rothman made the point sharply in a paper titled \"Terminology matters!\" They argued \"incomplete\" implies a deficit. Heritage speakers are native speakers of their heritage variety, just as speakers raised in the country are native speakers of theirs. Their proposed terms include <i>differential</i> or <i>divergent attainment</i>. Polinsky and others reply that some structures really do develop and then erode in childhood (attrition), so loss is real for some features.",
            "Both sides agree on the data: heritage grammar differs in predictable places, and input explains most of it. The disagreement is how to describe it. For you, the practical message is that differences are about what you heard, so more input (reading, writing, conversation) changes them."
          ],
          connection: "<b>Logic</b>: whether a word like \"incomplete\" is neutral or loaded changes how the same data reads. That's framing, which also shows up in idea 5. <b>English Essays</b>: watch for claim words that are too strong, a pattern from your own Mistakes list."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Bilinguals recognize <i>hospital</i> faster than a matched non-cognate. Why?", options: ["Both languages activate the same form and meaning, so they add up", "Cognates are always shorter", "Bilinguals read English faster"], answer: 0,
            why: "Non-selective access: both lexicons push toward the same word, which speeds recognition." },
          { q: "Why was switching back into the stronger language slower in Meuter & Allport's study?", options: ["The strong language had been suppressed and had to be released", "The strong language is used less", "People forgot the task"], answer: 0,
            why: "Using the weaker language requires inhibiting the stronger one; undoing that inhibition costs time." },
          { q: "What's the main objection to the term \"incomplete acquisition\"?", options: ["Heritage speakers may have fully learned the variety they actually heard", "Heritage speakers have no differences", "It's too hard to pronounce"], answer: 0,
            why: "Pascual y Cabo & Rothman; Kupisch & Rothman: different input, not unfinished learning." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Describe what research says about the heritage speaker's mind: what's strong, what tends to differ, and why. Then take a side on the \"incomplete acquisition\" debate and defend it.",
          focus: "both languages active (non-selective access, cognates, Thierry & Wu); heritage strengths: pronunciation, listening (Au et al. 2002); differences: inflectional morphology (subjunctive, preterite/imperfect, gender), formal vocabulary; input explains it; debate: incomplete (Montrul) vs differential/divergent (Pascual y Cabo & Rothman; Kupisch & Rothman 2018), attrition is real for some features; take a side",
          help: ["Where are heritage speakers usually strongest, and why?", "What does 'incomplete' assume about the standard?"],
          min: 80,
          placeholder: "A heritage speaker's mind…",
          model: "A heritage speaker's two languages are both active all the time, like any bilingual's, which is why cognates speed recognition and false friends slow it. Heritage speakers are usually strongest in pronunciation and listening, because early exposure to sounds sticks; even childhood overhearers later had better accents. Differences tend to show up in inflectional morphology, like the subjunctive and preterite vs imperfect, and in formal vocabulary, because those need lots of varied input. I think 'differential attainment' is the better term. Heritage speakers often learned the variety they heard completely, and 'incomplete' compares them to input they never got. Attrition is real for some features, but input, not ability, explains most differences, and more input changes them.",
          selfCheck: ["Did you name a strength and a weakness with reasons?", "Did you take a clear side?", "Did you acknowledge the other side's best point (attrition)?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Use your bilingual brain on purpose.",
          tasks: [
            "Make a short list of ChemE or Diff Eq terms and their Spanish cognates (ecuación diferencial, valor propio, molécula). Read one short science text in Spanish this week.",
            "Notice your own code-switching for a day. Where in the sentence do you switch? Does it match Poplack's rule (switching where the word orders line up)?",
            "Pick one heritage soft spot from your Spanish Mistakes list (subjunctive, accents, preterite vs imperfect) and write a 5-sentence paragraph that uses it on purpose."
          ],
          noteLabel: "Your cognate list or switching notes (optional)"
        }
      ]
    },

    // ---------------------------------------------------------------- 5
    {
      id: "l5", unit: "u5", title: "Does your language shape your thoughts?", subtitle: "Russian blues, Spanish accidents, and which famous findings held up",
      steps: [
        { type: "cards", label: "Meet", principle: "Concrete before abstract",
          hookTag: "+ PUZZLE",
          hook: "In English you say \"I broke the vase.\" In Spanish you'd often say \"Se me rompió el florero\", roughly \"the vase broke on me.\" Does that change what a witness remembers about who did it?",
          intro: "The <b>Sapir–Whorf hypothesis</b> says the language you speak shapes how you think. The strong version (language <i>determines</i> thought) is almost certainly wrong. The weak version (language <i>nudges</i> attention and memory) has real evidence, and some famous failures.",
          cards: [
            { h: "Russian blues", t: "Russian has two basic words for blue: <i>goluboy</i> (light) and <i>siniy</i> (dark). Winawer and colleagues (2007) found Russian speakers were faster at telling blues apart when they crossed that boundary. English speakers showed no such edge.", ex: "The edge vanished when Russians did a word task at the same time." },
            { h: "Who did it?", t: "Fausey & Boroditsky (2011): after watching videos of accidents, English speakers remembered <b>who</b> caused accidental events better than Spanish speakers did. For intentional events, both groups did equally well.", ex: "Spanish often describes accidents without an agent." },
            { h: "Thinking for speaking", t: "Slobin (1996): each language makes you notice certain details in order to talk. English packs manner into the verb (<i>ran out</i>); Spanish packs path (<i>salió corriendo</i>).", ex: "The effect is strongest while you're preparing to speak." },
            { h: "Numbers", t: "The Pirahã of Brazil have no exact number words. They matched quantities fine when objects stayed in view, but struggled when they had to remember exact amounts (Frank et al., 2008).", ex: "Number words work like a memory tool." }
          ],
          connection: "<b>Linguistics › Chapter 1</b>: semantics and syntax (who is the subject) are where these effects live. <b>Memory idea 5</b>: Loftus showed one word (\"smashed\" vs \"hit\") changes what witnesses remember. This is a whole language's habits doing something similar.",
          check: { q: "Russian speakers' advantage for blues disappeared when they rehearsed numbers at the same time. What does that suggest?", options: ["The effect works through language being active during the task", "Russians see color differently in their eyes", "The effect was never real"], answer: 0,
            hint: "What does a verbal task occupy?",
            why: "Blocking the language system removed the edge, so language is shaping perception on the fly, not rewiring the eye. That's the weak version of Whorf." }
        },
        { type: "partial", label: "Predict", principle: "Pretesting",
          q: "<b>Boroditsky, Schmidt & Phillips, 2003.</b> German speakers (der Schlüssel, masculine) described a key as hard and jagged; Spanish speakers (la llave, feminine) described it as golden and intricate. What happened when other researchers tried to replicate this?",
          options: ["Replicated strongly with larger samples", "Didn't replicate in a large careful test", "Replicated only in Spanish"],
          answer: 1,
          hint: "The original appeared in a book chapter with few methodological details.",
          why: "In 2014 Mickan, Schiefke and Stefanowitsch tested German and Spanish speakers and <b>found no gender effect</b> on adjectives. A 2019 systematic review found gender effects mostly in tasks where people could use language to answer, consistent with \"thinking for speaking\"."
        },
        { type: "reading", label: "The study", principle: "Elaboration: original studies",
          title: "Who broke the vase? Spanish, English and eyewitness memory",
          paras: [
            "In 2011 Caitlin Fausey and Lera Boroditsky showed English and Spanish speakers short videos of people popping balloons, breaking eggs and spilling drinks, some on purpose and some by accident. Later, participants saw photos and had to say who had done each action.",
            "For intentional events, both groups remembered the person equally well. For <b>accidental</b> events, English speakers remembered the person better. When the same people described the videos, English speakers mostly used agentive sentences (\"She broke the egg\") even for accidents, while Spanish speakers more often used non-agentive forms (\"Se rompió el huevo\"). Memory followed the habit of the language.",
            "An earlier study (Fausey & Boroditsky, 2010) found that even within English, reading \"she ripped the costume\" instead of \"the costume ripped\" led readers to assign more blame and a higher fine. The [[agentive framing|describing an event with a person as the one who did it, rather than as something that happened]] changed judgments of responsibility.",
            "The effect is modest, and it's about what people tend to <i>encode</i>, not what they can perceive. A Spanish speaker can obviously see who knocked the vase over. But a language that habitually leaves the agent out of accidents gives speakers less reason to store it. That fits Slobin's thinking-for-speaking idea: we notice what our language makes us say."
          ],
          connection: "<b>Memory idea 5</b>: like Loftus's \"smashed\" vs \"hit\", framing shapes memory. <b>Spanish</b>: <i>se me olvidó</i>, <i>se me cayó</i>. Notice how often Spanish frames mishaps as happening to you. <b>Law</b>: witness memory and blame both shift with grammar."
        },
        { type: "reading", label: "The debate", principle: "Elaboration: real debates",
          title: "Strong Whorf, weak Whorf, and which results survived",
          paras: [
            "Whorf's original claims, from the 1930s and 40s, included the idea that the Hopi language has no concept of time. Later linguists, especially Ekkehart Malotki in 1983, documented that Hopi has plenty of time expressions. By the 1970s, research on color terms (Berlin & Kay, 1969) suggested that color categories are fairly universal, and Whorf fell out of favor.",
            "The modern revival, led by Boroditsky, Stephen Levinson and others, tested weaker claims with experiments. Some held up well: the Russian blues effect, number words and exact memory, and Levinson's work on languages like Guugu Yimithirr, whose speakers use compass directions instead of left and right and keep track of north all the time. Others didn't. Boroditsky's 2001 finding that Mandarin speakers think of time vertically failed several replications (January & Kako, 2007), and the grammatical gender effects mostly failed too.",
            "Even the compass results are debated. In 2002 Peggy Li and Lila Gleitman showed that English speakers could be pushed toward compass-like answers by changing the room's landmarks, suggesting the tasks measure flexible strategies, not fixed ways of thinking. Levinson's team replied that the cross-cultural differences are large and consistent in real fieldwork.",
            "The current consensus looks like this. Language rarely limits what you <i>can</i> think. It does shape what you habitually notice, remember and find easy, especially when language is active during the task. That's a weaker claim than Whorf's, and it's backed by much better evidence."
          ],
          connection: "<b>Attention idea 5</b>: like ego depletion, the biggest Whorf claims shrank under replication, while the careful, narrow ones survived. <b>Logic</b>: \"language determines thought\" vs \"language influences thought\" is the difference between a universal claim and a weak, testable one."
        },
        { type: "quiz", label: "Try", principle: "Retrieval + interleaving", items: [
          { q: "Spanish speakers remembered the agent of accidental (not intentional) events less well. Why only accidental?", options: ["Spanish habitually leaves the agent out of accidents, but not intentional actions", "Spanish speakers have worse memory", "Accidents were harder to see"], answer: 0,
            why: "Memory followed the language's habits, which differ only for accidents (se rompió vs lo rompió)." },
          { q: "Which Whorf finding failed replication?", options: ["Grammatical gender changing how people describe objects", "Russian speakers' faster blue discrimination", "Number words helping exact memory"], answer: 0,
            why: "Mickan et al. (2014) didn't replicate the key/bridge gender effect. The other two have held up better." },
          { q: "Which claim best matches the current evidence?", options: ["Language nudges what we notice and remember, especially when language is active", "Language determines what we can think", "Language has no effect on thought"], answer: 0,
            why: "Weak Whorf: real but limited effects, many working through language in the moment." }
        ]},
        { type: "write", label: "Write", principle: "Generation effect",
          prompt: "Does speaking Spanish and English make you think differently in each? Answer using at least two studies, separate what's well supported from what isn't, and give your own example.",
          focus: "strong vs weak Whorf; Russian blues (vanishes with verbal interference); Fausey & Boroditsky Spanish/English agent memory for accidents; thinking for speaking (Slobin: path vs manner); gender effects failed (Mickan 2014); Mandarin time failed; consensus: nudges habitual attention and memory, doesn't limit thought; personal example (se me cayó, salió corriendo)",
          help: ["Which studies held up, and which didn't?", "Where in your own Spanish do you notice a different way of framing something?"],
          min: 80,
          placeholder: "Speaking two languages probably…",
          model: "Speaking two languages probably doesn't give me two ways of thinking, but it may nudge what I notice. The strong claim, that language decides what you can think, isn't supported. The weak version has good evidence. Russian speakers tell blues apart faster across their two blue words, but the edge disappears when their language system is busy. Fausey and Boroditsky found Spanish speakers remembered who caused accidents less well than English speakers, matching how Spanish says 'se rompió' instead of 'I broke it.' Other findings, like grammatical gender changing how people describe keys, failed to replicate. In my own Spanish, 'se me olvidó' frames forgetting as something that happened to me, and I do think I feel less blame saying it.",
          selfCheck: ["Did you separate strong from weak Whorf?", "Did you use one study that held up and one that failed?", "Did you give a personal example?"]
        },
        { type: "apply", label: "Use it", principle: "Transfer to your own life",
          intro: "Watch your languages frame things.",
          tasks: [
            "For one day, notice how you describe your own mistakes in Spanish vs English (\"se me cayó\" vs \"I dropped it\"). Does one feel like less blame?",
            "Describe the same short video clip (someone running across a street) in Spanish, then in English. Which details did each language make you include?",
            "Read one news story about an accident in English and in Spanish. Who is the subject of the main sentence in each?"
          ],
          noteLabel: "What did you notice? (optional)"
        }
      ]
    }
  ],

  sources: [
    { t: "Brown & McNeill, \"The 'tip of the tongue' phenomenon\" (1966); Levelt, Speaking (1989); Vigliocco, Antonini & Garrett (1997)" },
    { t: "Thompson, Emmorey & Gollan, \"Tip of the fingers experiences by deaf signers\" (2005); Burke, MacKay, Worthley & Wade (1991)" },
    { t: "Gollan & Acenas (2004); Gollan, Bonanni & Montoya (2005); Gollan et al., frequency-lag hypothesis (2008)" },
    { t: "McConkie & Rayner (1975); Pollatsek et al. (1981); Rayner, White, Johnson & Liversedge, \"Raeding wrods with jubmled lettres\" (2006)" },
    { t: "Schotter, Tran & Rayner (2014); Rayner, Schotter, Masson, Potter & Treiman, \"So much to read, so little time\", PSPI (2016); Brysbaert (2019)" },
    { t: "Seymour, Aro & Erskine, \"Foundation literacy acquisition in European orthographies\" (2003); National Reading Panel (2000)" },
    { t: "Bever (1970); Frazier & Fodor (1978); Trueswell, Tanenhaus & Garnsey (1994); Tanenhaus et al., Science (1995)" },
    { t: "Kutas & Hillyard (1980); Christianson, Hollingworth, Halliwell & Ferreira (2001); Ferreira (2003)" },
    { t: "DeLong, Urbach & Kutas (2005); Nieuwland et al., eLife (2018); Wicha, Moreno & Kutas (2004)" },
    { t: "Costa, Caramazza & Sebasti\u00e1n-Gall\u00e9s (2000); Thierry & Wu, PNAS (2007); Meuter & Allport (1999)" },
    { t: "Poplack, \"Sometimes I'll start a sentence in Spanish y termino en espa\u00f1ol\" (1980)" },
    { t: "Montrul, Incomplete Acquisition in Bilingualism (2008); Au, Knightly, Jun & Oh (2002); Pascual y Cabo & Rothman (2012); Kupisch & Rothman, \"Terminology matters!\" (2018)" },
    { t: "Winawer et al., \"Russian blues reveal effects of language on color discrimination\", PNAS (2007)" },
    { t: "Fausey & Boroditsky (2010, 2011); Slobin, \"From 'thought and language' to 'thinking for speaking'\" (1996)" },
    { t: "Frank, Everett, Fedorenko & Gibson (2008); Malotki, Hopi Time (1983); Berlin & Kay (1969)" },
    { t: "Boroditsky, Schmidt & Phillips (2003); Mickan, Schiefke & Stefanowitsch (2014); Boroditsky (2001); January & Kako (2007); Li & Gleitman (2002)" },
    { t: "Cherry, \"Some experiments on the recognition of speech, with one and with two ears\" (1953)" },
    { t: "Broadbent, Perception and Communication (1958); Treisman, \"Selective attention in man\" (1964)" },
    { t: "Moray (1959); Wood & Cowan (1995); Conway, Cowan & Bunting, \"The cocktail party phenomenon revisited\" (2001)" },
    { t: "Lavie, \"Perceptual load as a necessary condition for selective attention\" (1995)" },
    { t: "Simons & Chabris, \"Gorillas in our midst\" (1999); Simons & Levin (1998); Rensink, O'Regan & Clark (1997)" },
    { t: "Drew, V\u00f5 & Wolfe, \"The invisible gorilla strikes again\", Psychological Science (2013)" },
    { t: "Chabris et al., \"You do not talk about Fight Club if you do not notice Fight Club\" (2011)" },
    { t: "Stroop, \"Studies of interference in serial verbal reactions\" (1935); MacLeod (1991)" },
    { t: "Shiffrin & Schneider (1977)" },
    { t: "Bialystok et al. (2004); Paap & Greenberg (2013); de Bruin, Treccani & Della Sala (2015); Lehtonen et al. (2018)" },
    { t: "Jersild (1927); Rogers & Monsell, \"Costs of a predictable switch between simple cognitive tasks\" (1995)" },
    { t: "Strayer & Johnston (2001); Strayer, Drews & Crouch (2006); Drews, Pasupathi & Strayer (2008); Watson & Strayer (2010)" },
    { t: "Ophir, Nass & Wagner (2009); Wiradhany & Nieuwenstein (2017); Uncapher & Wagner (2018); Ward et al. (2017)" },
    { t: "Killingsworth & Gilbert, \"A wandering mind is an unhappy mind\", Science (2010)" },
    { t: "Baumeister et al. (1998); Job, Dweck & Walton (2010); Hagger et al. RRR (2016); Carter et al. (2015); Vohs et al. (2021)" },
    { t: "Nickerson & Adams, \"Long-term memory for a common object\", Cognitive Psychology (1979)" },
    { t: "Craik & Lockhart, \"Levels of processing\", J. Verbal Learning & Verbal Behavior (1972)" },
    { t: "Craik & Tulving, \"Depth of processing and the retention of words in episodic memory\", JEP: General (1975)" },
    { t: "Morris, Bransford & Franks, \"Levels of processing versus transfer appropriate processing\" (1977)" },
    { t: "Scoville & Milner, \"Loss of recent memory after bilateral hippocampal lesions\" (1957)" },
    { t: "Cowan, \"The magical number 4 in short-term memory\", Behavioral and Brain Sciences (2001)" },
    { t: "Chase & Simon, \"Perception in chess\", Cognitive Psychology (1973)" },
    { t: "Glanzer & Cunitz, \"Two storage mechanisms in free recall\" (1966)" },
    { t: "Jaeggi et al., \"Improving fluid intelligence with training on working memory\", PNAS (2008)" },
    { t: "Redick et al., \"No evidence of intelligence improvement after working memory training\", JEP: General (2013)" },
    { t: "Melby-Lerv\u00e5g & Hulme, \"Is working memory training effective? A meta-analytic review\" (2013)" },
    { t: "Simons et al., \"Do 'brain-training' programs work?\", Psychological Science in the Public Interest (2016)" },
    { t: "Murre & Dros, \"Replication and analysis of Ebbinghaus' forgetting curve\", PLOS ONE (2015)", u: "https://doi.org/10.1371/journal.pone.0120644" },
    { t: "Jenkins & Dallenbach, \"Obliviscence during sleep and waking\" (1924)" },
    { t: "McCloskey & Cohen, \"Catastrophic interference in connectionist networks\" (1989)" },
    { t: "McClelland, McNaughton & O'Reilly, \"Why there are complementary learning systems\u2026\", Psychological Review (1995)" },
    { t: "Hardt, Nader & Nadel, \"Decay happens: the role of active forgetting in memory\" (2013)" },
    { t: "Roediger & Karpicke, \"Test-enhanced learning\", Psychological Science (2006)" },
    { t: "Karpicke & Blunt, \"Retrieval practice produces more learning than elaborative studying with concept mapping\", Science (2011)" },
    { t: "van Gog & Sweller (2015) and Karpicke & Aue (2015), Educational Psychology Review" },
    { t: "Bartlett, Remembering (1932)" },
    { t: "Loftus & Palmer, \"Reconstruction of automobile destruction\" (1974)" },
    { t: "Loftus & Pickrell, \"The formation of false memories\" (1995)" },
    { t: "Wixted & Wells, \"The relationship between eyewitness confidence and identification accuracy\", PSPI (2017)" },
    { t: "Innocence Project: eyewitness misidentification", u: "https://innocenceproject.org/eyewitness-misidentification/" },
    { t: "OpenStax Psychology 2e, Chapter 8: Memory (CC BY 4.0)", u: "https://openstax.org/books/psychology-2e/pages/8-introduction" }
  ]
};
