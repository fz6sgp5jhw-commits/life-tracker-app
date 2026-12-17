// The Lab's page, as one string (the parts are Molecule Lab's index.html, minus the Study tab, the Study sheet,
// the multiple-choice name check and the Fischer placeholder). lab-app.js puts it in a shadow root.
export const MARKUP = `
<div id="tip" role="tooltip"></div>
<svg id="ringGhost"></svg>
<form id="ringPop"><div class="card-h"><h2>Ring size</h2></div><div class="rp-body"><label for="ringSize">Atoms:</label><input id="ringSize" type="number" min="3" max="40" value="6" inputmode="numeric"><button class="primary" type="submit">OK</button><button type="button" id="ringCancel">Cancel</button></div></form>
<nav class="apptabs" role="tablist" aria-label="Lab sections">
  <button type="button" class="apptab" role="tab" data-app="mol" aria-selected="true">Molecule</button>
  <button type="button" class="apptab" role="tab" data-app="rx" aria-selected="false">Reactions</button>
  <button type="button" class="apptab" role="tab" data-app="hw" aria-selected="false">Homework</button>
</nav>
<main data-app="mol">
  <div class="col">
    <section class="card" id="buildCard">
      <div class="card-h"><h2>Build from a SMILES</h2></div>
      <div class="card-b">
        <form class="search" id="nameForm">
          <input id="nameInput" type="text" autocomplete="off" spellcheck="false" placeholder="A SMILES, e.g. CC(C)CCO or C[C@H](O)CC">
          <button class="primary" id="nameBtn" type="submit">Build</button>
        </form>
        <div class="chips" id="chips"></div>
        <div class="msg" id="nameMsg"></div>
      </div>
    </section>

    <section class="card">
      <div class="card-h"><h2>Draw</h2></div>
      <div id="editor"></div>
      <div class="editor-bar">
        <span class="hint" style="margin:0">Tip: draw a closed circle on the canvas, then type a number to add a ring of any size. Hover a toolbar button for help.</span>
        <span class="spacer"></span>
        <button id="clearBtn" type="button">Clear</button>
      </div>
    </section>

    <section class="card mol-only" id="nameCard">
      <div class="card-h"><h2>Name &amp; properties</h2></div>
      <div class="card-b">
        <div class="namebox"><div id="iupac" class="result-name empty">Draw or build a molecule to start.</div>
        <div id="common" class="common"></div><div id="course" class="common"></div></div>
        <div id="verify"></div>
        <details class="howto" id="explain" hidden><summary>How this name was built</summary><ol id="explainSteps"></ol></details>
        <dl class="facts" id="facts" hidden>
          <dt>Formula</dt><dd id="fFormula"></dd>
          <dt>Molar mass</dt><dd id="fMass"></dd>
          <dt>Stereo</dt><dd id="fStereo"></dd>
          <dt>SMILES</dt><dd class="mono" id="fSmiles"></dd>
        </dl>
        <div class="row">
          <button class="primary" id="nameItBtn" type="button" disabled>Get IUPAC name</button>
          <button id="copyBtn" type="button" disabled>Copy SMILES</button>
        </div>
        <div class="msg" id="nameItMsg"></div>
        <div class="note" id="aiNote">Formula, mass, stereo (R/S, E/Z) and SMILES are calculated in the page and are reliable. The name comes from the built-in IUPAC namer (chains, rings, benzene and the common functional groups). PubChem and OPSIN can’t be reached from the Library, so a name is not double-checked here; when the namer can’t handle a structure it says so rather than guessing.</div>
      </div>
    </section>
  </div>

  <div class="col">
    <section class="card" id="viewerWin">
      <div class="card-h"><h2>Viewer</h2></div>
      <div class="tabs" role="tablist">
        <button class="tab" role="tab" data-view="v3d" aria-selected="true">3D model</button>
        <button class="tab" role="tab" data-view="v2d" aria-selected="false">Line drawing</button>
        <button class="tab" role="tab" data-view="vchair" aria-selected="false">Chair</button>
        <button class="tab" role="tab" data-view="vnewman" aria-selected="false">Newman</button>
      </div>
      <div class="panel">
      <div class="view active" id="v3d">
        <div class="rx-only scene-add" id="sceneAdd"><span class="rx-lab" id="sceneNote"></span><div class="chips" id="sceneChips"></div>
          <label class="scene-names" id="sceneNamesBox" hidden><input type="checkbox" id="sceneNames" checked> Names under the molecules</label></div>
        <div id="viewer3d"><div class="overlay" id="overlay3d">Your molecule will appear here in 3D.</div></div>
        <div class="controls">
          <div class="seg" id="styleSeg">
            <button data-style="ballstick" aria-pressed="true">Ball &amp; stick</button>
            <button data-style="stick" aria-pressed="false">Sticks</button>
            <button data-style="spacefill" aria-pressed="false">Space-filling</button>
            <button data-style="wire" aria-pressed="false">Wireframe</button>
          </div>
          <label class="toggle"><input type="checkbox" id="showH" checked> Hydrogens</label>
          <label class="toggle"><input type="checkbox" id="spin"> Spin</label>
          <label class="toggle"><input type="checkbox" id="labels"> Atom labels</label>
          <button id="reconfBtn" type="button" title="Generate another low-energy shape">New conformer</button>
        </div>
      </div>

      <div class="view" id="v2d">
        <div id="line2d"><div class="placeholder">Your molecule's skeletal (bond-line) drawing will appear here.</div></div>
      </div>

      <div class="view" id="vchair">
        <div id="chairBox">
          <div id="viewerChair"><div class="overlay" id="overlayChair">Draw or build a cyclohexane-type ring (six-membered, no double bonds in the ring) to see its chairs.</div></div>
          <div class="chairtag" id="chairTag"></div>
          <div class="chairkey" id="chairKey" hidden><span class="ax">ax = axial</span><br><span class="eq">eq = equatorial</span><br><span class="rn">1–6 ring atoms</span></div>
        </div>
        <div class="controls">
          <select id="ringSel" hidden aria-label="Which ring"></select>
          <button class="primary" id="flipBtn" type="button" disabled title="Flip to the other chair: every axial group becomes equatorial and vice versa">⟲ Ring flip</button>
          <label class="toggle"><input type="checkbox" id="chairHLabels"> Label every H</label>
          <label class="toggle"><input type="checkbox" id="chairSpin"> Spin</label>
        </div>
        <div class="chairinfo" id="chairInfo"></div>
      </div>

      <div class="view" id="vnewman">
        <div id="newmanBox">
          <svg id="newmanSvg" viewBox="-165 -150 330 300" role="img" aria-label="Newman projection: tap to turn the back carbon 60°"></svg>
          <div class="overlay" id="newmanOverlay">Draw or name a molecule with a C–C single bond (not in a ring) to look along it.</div>
          <div class="chairtag" id="newmanTag"></div>
          <div class="chairkey nw-key"><span style="color:#7dff7d">front C = dot</span> · <span style="color:#2fbf2f">back C = circle</span></div>
        </div>
        <div class="controls">
          <select id="nwBond" hidden aria-label="Which C–C bond to look along"></select>
          <button id="nwLeft" type="button" disabled title="Turn the back carbon 60° one way">⟲ 60°</button>
          <button id="nwRight" type="button" disabled title="Turn the back carbon 60° the other way">60° ⟳</button>
          <button id="nwAnti" type="button" disabled title="Jump to the lowest-energy shape where E2 can happen">Show anti H</button>
          <button id="nwQuiz" type="button" disabled>Quiz me</button>
        </div>
        <div class="nw-quiz" id="nwQuizBox" hidden><span id="nwQuizQ"></span> <button id="nwCheck" type="button" class="primary">Check</button> <span id="nwQuizMsg"></span></div>
        <div class="chairinfo" id="newmanInfo"></div>
      </div>
      </div>
    </section>

    <section class="card rx-only" id="rxWin">
      <div class="card-h"><h2>Reactions: substitution, elimination and additions</h2></div>
      <div class="card-b">
        <div id="rxRank" hidden>
          <div class="msg warn" id="rxRankNote"></div>
          <div class="row"><button type="button" id="rxRankSN1" aria-pressed="false">Rank by SN1 rate</button><button type="button" id="rxRankSN2" aria-pressed="false">Rank by SN2 rate</button><button type="button" id="rxRankE1" aria-pressed="false">Rank by E1 rate (acid)</button><button type="button" id="rxRankAlk" aria-pressed="false">Rank alkenes by stability</button><button type="button" id="rxRankRad" aria-pressed="false" title="Drawn radicals, or alkanes by their weakest C–H">Rank radicals by stability</button><button type="button" id="rxPlan" aria-pressed="false" title="Two molecules: start (first) and target (second)">Plan: first → second</button></div>
          <ol class="rx-ranklist" id="rxRankList"></ol>
        </div>
        <div id="rxMain">
          <div class="rx-facts" id="rxFacts" hidden>
            <div class="rx-facth">Reactivity facts</div>
            <dl class="facts" id="rxFactList"></dl>
          </div>
          <div class="rx-lab">Substrate: the molecule in the Draw window. For a reagent, type it, tap a chip, or draw it.</div>
          <div class="chips" id="rxSites" hidden></div>
          <div class="chips rx-steps" id="rxSteps"></div>
          <div class="note" id="rxStepNote" hidden></div>
          <form class="search" id="rxReagentForm">
            <input id="rxReagentInput" type="text" autocomplete="off" spellcheck="false" placeholder="Reagent, e.g. NaI, KOtBu, or 1) TsCl, py 2) NaCN, DMF">
            <button type="submit">Set</button>
          </form>
          <div class="chips" id="rxReagentChips"></div>
          <details class="rx-drawbox" id="rxDrawBox"><summary>Draw the reagent (not the substrate)</summary><div id="rxReagentEd"></div></details>
          <div class="rx-info" id="rxReagentInfo"></div>
          <div id="rxRoles" class="chips" hidden></div>
          <div class="rx-lab">Solvent: <span id="rxSolventType"></span></div>
          <div class="chips" id="rxSolvents"></div>
          <div class="row"><button type="button" id="rxHeat" aria-pressed="false">🔥 Heat</button><button type="button" class="primary" id="rxPredict" disabled>Predict</button></div>
          <div class="msg" id="rxMsg" hidden></div>
          <div id="rxOut" hidden>
            <div class="msg warn" id="rxStale" hidden></div>
            <div class="rx-chain" id="rxChain" hidden></div>
            <div class="rx-path" id="rxPath"></div>
            <div class="rx-pathinfo" id="rxPathInfo" hidden></div>
            <div class="rx-lamps" id="rxLamps"></div>
            <div class="rx-lab">Tap a lit lamp to watch its mechanism.</div>
            <div id="rxNotes"></div>
            <div class="rx-cards" id="rxCards"></div>
          </div>
        </div>
        <details class="rx-help" id="rxClassifyBox">
          <summary>Classify additions (pick all that apply)</summary>
          <p>One line per option: the alkene as SMILES, then <b>&gt;&gt;</b>, then the reagent. Each row is the same answer the Addition card gives.</p>
          <textarea id="rxClassifyIn" rows="4" spellcheck="false" placeholder="C=CC(C)(C)C >> H2SO4&#10;CC1=CCCCC1 >> BH3·THF; H2O2/OH-&#10;CC1=CCCCC1 >> Br2, H2O"></textarea>
          <div class="row"><button type="button" id="rxClassify">Classify</button></div>
          <div class="rx-classwrap"><table class="rx-classtab" id="rxClassifyOut" hidden></table></div>
        </details>
        <details class="rx-help">
          <summary>How to use this for homework</summary>
          <ol>
            <li>Draw the substrate in the Draw window, or type its SMILES in “Build from a SMILES”. Show stereo with wedges (Fischer projections can’t be drawn: redraw them with wedges).</li>
            <li>Type the reagent (NaCN, sodium ethoxide, KOtBu…) or tap a chip. The usual solvent is filled in; change it to match the problem, and press 🔥 Heat if the problem says heat or a temperature.</li>
            <li>Press Predict. Tap each box of the decision path to see the rule, then read the lamps: bright = major, dim = minor or competing, off = doesn’t happen.</li>
            <li>Each result card gives the product, its name, R/S or E/Z and “Stereospecific Y/N”. Tap a lit lamp to step through the mechanism and press WHY? for the reasons.</li>
            <li>Sequences (e.g. 1) TsCl, pyridine 2) NaCN, DMF): type the whole line into the reagent box and press Set, or press “+ Add step 2” and set each step’s reagent, solvent and heat. Predict runs every step on the product of the step before; tap a step in the strip to see it, “Continue from this” to carry on from a minor product instead, and “▶ Watch all steps” for the mechanisms one after another.</li>
            <li>Ranking problems: draw all the molecules side by side in the Draw window, then press “Rank by SN1 rate” or “Rank by SN2 rate”.</li>
            <li>Synthesis problems: draw the start and the target side by side (start first), then press “Plan: first → second”. Short SN/E routes are tried first, then a forward search (alkanes, alcohols, halides, alkenes, epoxides; up to 4 steps) lists the shortest routes.</li>
            <li>“Pick all that apply” (Markovnikov, anti-Markovnikov, stereospecific): open “Classify additions”, paste one line per option and press Classify.</li>
          </ol>
        </details>
      </div>
    </section>

    <section class="card rx-only" id="mechWin" hidden>
      <div class="card-h"><h2 id="mechTitle">Mechanism</h2><span class="wbtns"><button type="button" id="mechClose" aria-label="Close mechanism">×</button></span></div>
      <div class="card-b"><div id="mechMount"></div></div>
    </section>
    </section>

    <section class="card rx-only" id="pwWin">
      <div class="card-h"><h2>Which pathway wins?</h2></div>
      <div class="card-b">
        <p class="note" id="pwIntro"></p>
        <div class="chips" id="pwConds"></div>
        <div class="chips pw-rows" id="pwRows"></div>
        <div class="pw-tablewrap"><table class="pw-table" id="pwTable"></table></div>
        <ul class="pw-list" id="pwList"></ul>
        <div class="note" id="pwLegend"></div>
        <div class="pw-detail" id="pwDetail" hidden></div>
        <div class="note" id="pwFixed"></div>
      </div>
    </section>

    <section class="card hw-only" id="hwWin" aria-label="Homework">
      <div class="card-h"><h2>Homework</h2></div>
      <div class="card-b" id="hwBody"></div>
    </section>
`;
