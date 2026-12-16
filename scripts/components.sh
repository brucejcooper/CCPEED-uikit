#!/usr/bin/env bash
# Writes the v0.3 component examples (one page each, docs and fixture).
# Run once to create them; after that, edit the pages themselves.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/icons.sh
P=scripts/example-page.sh
t() { echo "<ccp-time><time datetime=\"$1\">$2</time></ccp-time>"; }

# ---- accordion, collapsible -------------------------------------------------
$P examples/accordion/accordion.html "Accordion" "Accordion" "Stacked <details> sharing a name, so opening one closes the others. No script; the open and close animate where the browser can." <<EOF
<div class="accordion center" data-width="narrow">
  <details name="faq" open><summary>What does an agent run as?</summary><div><p>Its own VM, as an unprivileged user, with only the grants the task has been given.</p></div></details>
  <details name="faq"><summary>Can it touch production?</summary><div><p>Only through an approval: what, where and why, decided by a person.</p></div></details>
  <details name="faq"><summary>What happens when it finishes?</summary><div><p>It says so and waits. Close accepts the work and destroys its VM; a reply sends it back.</p></div></details>
</div>
EOF
$P examples/collapsible/collapsible.html "Collapsible" "Collapsible" "One <details class=\"collapsible\">: show and hide a section in place. No script." <<EOF
<div class="center stack" data-width="narrow">
  <p><strong>3 hosts</strong> changed in this deploy: <code>mail</code></p>
  <details class="collapsible"><summary>Show 2 more</summary><ul class="stack" data-gap="xs"><li><code>runner</code></li><li><code>agents</code></li></ul></details>
</div>
EOF

# ---- alert dialog, drawer, sheet sides ------------------------------------------
$P examples/dialog/alert-dialog.html "Alert dialog" "Alert dialog" "A modal that needs a decision: role=alertdialog, no close on a click outside, the safe choice first and focused." <<EOF
<button type="button" data-variant="destructive" commandfor="confirm-delete" command="show-modal" id="open-alert">Delete board</button>
<dialog data-ccp-dialog id="confirm-delete" role="alertdialog" aria-labelledby="ad-title" aria-describedby="ad-desc">
  <div>
    <h2 id="ad-title">Delete the board homelab?</h2>
    <p id="ad-desc" class="muted">Its 6 tasks are kept, but they lose their board. This can't be undone.</p>
    <form method="post" action="/example/boards/homelab/delete" class="actions">
      <button type="button" commandfor="confirm-delete" command="close" autofocus>Cancel</button>
      <button data-variant="destructive">Delete board</button>
    </form>
  </div>
</dialog>
EOF
$P examples/drawer/drawer.html "Drawer" "Drawer" "A sheet from the bottom with a grab handle: the phone's natural panel. A <dialog data-ccp-dialog class=\"sheet\" data-side=\"bottom\">, opened by an invoker command." <<EOF
<button type="button" commandfor="drawer" command="show-modal" id="open-drawer">Move task</button>
<dialog data-ccp-dialog id="drawer" class="sheet" data-side="bottom" closedby="any" aria-labelledby="dr-title">
  <div>
    <div class="drawer-handle" aria-hidden="true"></div>
    <h2 id="dr-title">Move to a board</h2>
    <form method="post" action="/example/t/t-01/move" class="stack">
      <fieldset class="radio-group"><legend class="sr-only">Board</legend>
        <label><input type="radio" name="board" value="homelab" checked> homelab</label>
        <label><input type="radio" name="board" value="mc"> melissacameron.net</label>
      </fieldset>
      <div class="actions"><button type="button" commandfor="drawer" command="close">Cancel</button><button data-variant="primary">Move</button></div>
    </form>
  </div>
</dialog>
EOF
$P examples/dialog/sheet-sides.html "Sheet" "Every side" "A sheet from each edge: data-side=\"top\", \"right\" (the default), \"bottom\" or \"left\"." <<EOF
<div class="cluster">
  <button type="button" commandfor="s-top" command="show-modal">Top</button>
  <button type="button" commandfor="s-right" command="show-modal">Right</button>
  <button type="button" commandfor="s-bottom" command="show-modal">Bottom</button>
  <button type="button" commandfor="s-left" command="show-modal">Left</button>
</div>
<dialog data-ccp-dialog id="s-top" class="sheet" data-side="top" closedby="any" aria-label="Top sheet"><div><h2>From the top</h2><p class="muted">Search, or a notice.</p><div class="actions"><button type="button" commandfor="s-top" command="close">Close</button></div></div></dialog>
<dialog data-ccp-dialog id="s-right" class="sheet" data-side="right" closedby="any" aria-label="Right sheet"><div><h2>From the right</h2><p class="muted">Detail beside the page.</p><div class="actions"><button type="button" commandfor="s-right" command="close">Close</button></div></div></dialog>
<dialog data-ccp-dialog id="s-bottom" class="sheet" data-side="bottom" closedby="any" aria-label="Bottom sheet"><div><h2>From the bottom</h2><p class="muted">The phone's panel.</p><div class="actions"><button type="button" commandfor="s-bottom" command="close">Close</button></div></div></dialog>
<dialog data-ccp-dialog id="s-left" class="sheet" data-side="left" closedby="any" aria-label="Left sheet"><div><h2>From the left</h2><p class="muted">Navigation.</p><div class="actions"><button type="button" commandfor="s-left" command="close">Close</button></div></div></dialog>
EOF

# ---- aspect ratio, avatar, badge extras, breadcrumb --------------------------------
$P examples/aspect/aspect.html "Aspect ratio" "Aspect ratio" "A box of a fixed shape (data-ratio 16/9 by default, 4/3, 1/1, 3/4, 21/9); its image or video covers it." <<EOF
<div class="grid" data-min="sm">
  <figure class="stack" data-gap="xs"><div class="aspect"><svg viewBox="0 0 160 90" role="img" aria-label="A 16 by 9 placeholder"><rect width="160" height="90" fill="currentColor" opacity="0.08"/><path d="M0 70l40-30 30 20 40-35 50 45v20H0z" fill="currentColor" opacity="0.15"/></svg></div><figcaption class="muted text-sm">16/9</figcaption></figure>
  <figure class="stack" data-gap="xs"><div class="aspect" data-ratio="4/3"><svg viewBox="0 0 120 90" role="img" aria-label="A 4 by 3 placeholder"><rect width="120" height="90" fill="currentColor" opacity="0.08"/><circle cx="40" cy="35" r="12" fill="currentColor" opacity="0.15"/></svg></div><figcaption class="muted text-sm">4/3</figcaption></figure>
  <figure class="stack" data-gap="xs"><div class="aspect" data-ratio="1/1"><svg viewBox="0 0 90 90" role="img" aria-label="A square placeholder"><rect width="90" height="90" fill="currentColor" opacity="0.08"/></svg></div><figcaption class="muted text-sm">1/1</figcaption></figure>
</div>
EOF
$P examples/avatar/avatar.html "Avatar" "Avatars" "An image or initials, in four sizes, round or square, with a status dot (said in words too), and overlapping in a group." <<EOF
<div class="stack" data-gap="lg">
  <div class="cluster" data-gap="lg">
    <span class="avatar" data-size="sm" role="img" aria-label="Bruce Cooper">BC</span>
    <span class="avatar" role="img" aria-label="Bruce Cooper">BC</span>
    <span class="avatar" data-size="lg" role="img" aria-label="Melissa Cameron">MC</span>
    <span class="avatar" data-size="xl" role="img" aria-label="Melissa Cameron">MC</span>
    <span class="avatar" data-size="lg" data-shape="square" role="img" aria-label="homelab bot">HB</span>
    <span class="avatar" data-size="lg"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23737373'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23e5e5e5'/%3E%3Cpath d='M6 40a14 14 0 0 1 28 0' fill='%23e5e5e5'/%3E%3C/svg%3E" alt="Agent"></span>
  </div>
  <div class="cluster" data-gap="lg">
    <span class="avatar" data-status="online" role="img" aria-label="Bruce Cooper, online">BC</span>
    <span class="avatar" data-status="away" role="img" aria-label="Melissa Cameron, away">MC</span>
    <span class="avatar" data-status="busy" role="img" aria-label="Agent, busy">AG</span>
    <span class="avatar" data-status="offline" role="img" aria-label="Runner, offline">RU</span>
  </div>
  <div class="cluster">
    <span class="avatar-group" role="group" aria-label="Watching: Bruce, Melissa, the agent and 3 more">
      <span class="avatar" data-more aria-hidden="true">+3</span>
      <span class="avatar" aria-hidden="true">AG</span>
      <span class="avatar" aria-hidden="true">MC</span>
      <span class="avatar" aria-hidden="true">BC</span>
    </span>
    <span class="muted text-sm">6 watching</span>
  </div>
</div>
EOF
$P examples/badge/counts.html "Badge" "Counts, dots and icons" "A count (data-count), a bare dot with its word for screen readers, and a badge with an icon." <<EOF
<div class="stack">
  <div class="cluster"><span>Waiting on me</span><span class="badge" data-count>3</span><span>Inbox</span><span class="badge" data-count data-variant="secondary">128</span><span>Failed</span><span class="badge" data-count data-variant="destructive">2</span></div>
  <div class="cluster"><span class="dot" data-state="needs-input"></span><span>Needs input</span><span class="dot" data-state="working"></span><span>Working</span><span class="dot" data-state="done-accepted"></span><span>Done</span></div>
  <div class="cluster"><span class="badge" data-variant="outline">$I_GIT main</span><span class="badge" data-variant="secondary">$I_CLOCK 14 min</span><span class="badge" data-variant="success">Healthy</span><span class="badge" data-variant="info">Beta</span><span class="badge" data-variant="warning">Stale</span></div>
</div>
EOF
$P examples/breadcrumb/breadcrumb.html "Breadcrumb" "Breadcrumb" "Where this page sits, as an ordered list of links; the last item is the page itself (aria-current)." <<EOF
<div class="stack">
  <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="#">Home</a></li><li><a href="#">Boards</a></li><li><a href="#">homelab</a></li><li><a aria-current="page">Why did the nightly backup report not arrive?</a></li></ol></nav>
  <nav class="breadcrumb" aria-label="Breadcrumb, shortened"><ol><li><a href="#">Home</a></li><li><span class="breadcrumb-ellipsis" aria-label="2 more levels">…</span></li><li><a href="#">homelab</a></li><li><a aria-current="page">Settings</a></li></ol></nav>
</div>
EOF

# ---- buttons: loading, groups, split ------------------------------------------------
$P examples/button/loading.html "Button" "Loading and icon-only" "A button doing its work (aria-busy, disabled) shows a spinner; icon-only buttons in every size carry a name." <<EOF
<div class="stack">
  <div class="cluster"><button data-variant="primary" aria-busy="true" disabled>Raising</button><button aria-busy="true" disabled>Saving</button><button data-variant="secondary" aria-busy="true" disabled>Checking</button></div>
  <div class="cluster"><button data-size="icon-sm" aria-label="Add">$I_PLUS</button><button data-size="icon" aria-label="Add">$I_PLUS</button><button data-size="icon" data-variant="ghost" aria-label="Settings">$I_SETTINGS</button><button data-size="icon" data-variant="secondary" aria-label="Copy">$I_COPY</button><button data-size="icon" data-variant="destructive" aria-label="Delete">$I_TRASH</button></div>
</div>
EOF
$P examples/button-group/button-group.html "Button group" "Button groups and split buttons" "Buttons joined in a row (role=group), and a split button: the main action and a menu of the others." <<EOF
<div class="stack">
  <div class="button-group" role="group" aria-label="View"><button aria-pressed="true">List</button><button aria-pressed="false">Board</button><button aria-pressed="false">Timeline</button></div>
  <div class="button-group" role="group" aria-label="Pages"><button data-size="icon" aria-label="Previous">$I_LEFT</button><button data-size="icon" aria-label="Next">$I_RIGHT</button></div>
  <div class="cluster">
    <div class="button-group" role="group" aria-label="Deploy">
      <button data-variant="primary">Deploy mail</button>
      <button data-variant="primary" data-size="icon" popovertarget="deploy-more" aria-label="More deploy options">$I_DOWN</button>
    </div>
    <ccp-menu popover id="deploy-more" class="menu" data-align="end"><button type="button">Deploy and watch</button><button type="button">Build only</button><hr><button type="button" data-variant="destructive">Roll back</button></ccp-menu>
  </div>
</div>
EOF

# ---- form controls, one page each ---------------------------------------------------
$P examples/input/input.html "Input" "Input" "Text inputs: the plain field, with a label and description, disabled, invalid after interaction, a file input, and with an icon inside." <<EOF
<form class="stack center" data-width="narrow" novalidate>
  <div class="field"><label for="i-name">Task title</label><input id="i-name" name="title" placeholder="What do you want done?"><p>Short; the agent restates it.</p></div>
  <div class="field"><label for="i-email">E-mail</label><input id="i-email" name="email" type="email" required value="not an address"><p class="error">Enter an e-mail address.</p></div>
  <div class="field"><label for="i-off">Board</label><input id="i-off" value="homelab" disabled></div>
  <div class="field"><label for="i-file">Attachment</label><input id="i-file" type="file"></div>
  <div class="field"><label for="i-search">Search</label><span class="input-icon">$I_SEARCH<input id="i-search" type="search" placeholder="Search tasks"></span></div>
</form>
EOF
$P examples/input-group/input-group.html "Input group" "Prefix, suffix and addons" "A field joined to text, an icon or a button: .input-group with .addon spans and buttons." <<EOF
<div class="stack center" data-width="narrow">
  <div class="field"><label for="ig-url">Site</label><div class="input-group"><span class="addon">https://</span><input id="ig-url" value="wp.8bitcloud.com"></div></div>
  <div class="field"><label for="ig-mem">Memory</label><div class="input-group"><input id="ig-mem" type="number" value="4"><span class="addon">GB</span></div></div>
  <div class="field"><label for="ig-key">Public key</label><div class="input-group"><input id="ig-key" value="ssh-ed25519 AAAAC3Nza…" readonly><button type="button" data-size="icon" aria-label="Copy">$I_COPY</button></div></div>
  <div class="field"><label for="ig-q">Search</label><div class="input-group"><span class="addon">$I_SEARCH<span class="sr-only">Search</span></span><input id="ig-q" type="search" placeholder="hosts, tasks…"><button type="button">Go</button></div></div>
</div>
EOF
$P examples/textarea/textarea.html "Textarea" "Textarea" "A textarea that grows with its text (field-sizing: content), with a label and a count." <<EOF
<div class="field center" data-width="narrow"><label for="ta">What do you want done?</label><textarea id="ta" rows="3" placeholder="Describe the task">Find why last night's backup report didn't arrive, and fix it if it's ours.</textarea><p>The agent restates it before starting.</p></div>
EOF
$P examples/select/select.html "Select" "Select" "The native <select>, styled (and the customisable base-select where the browser has it); single, with groups, and disabled." <<EOF
<div class="stack center" data-width="narrow">
  <div class="field"><label for="se-b">Board</label><select id="se-b"><option>homelab</option><option>melissacameron.net</option><option>CCPEED-uikit</option></select></div>
  <div class="field"><label for="se-h">Host</label><select id="se-h"><optgroup label="Web"><option>caddy</option><option>wordpress</option></optgroup><optgroup label="Data"><option>fileserver</option><option>mail</option></optgroup></select></div>
  <div class="field"><label for="se-d">Model</label><select id="se-d" disabled><option>claude-opus-5-5</option></select></div>
</div>
EOF
$P examples/checkbox/checkbox.html "Checkbox" "Checkbox" "Native checkboxes: with a label and description, checked, indeterminate-looking groups, disabled." <<EOF
<fieldset class="radio-group center" data-width="narrow">
  <legend>Notify me</legend>
  <label><input type="checkbox" name="n" value="ask" checked> When an agent asks a question</label>
  <label><input type="checkbox" name="n" value="done" checked> When a task finishes</label>
  <label><input type="checkbox" name="n" value="grant"> When a grant is used</label>
  <label><input type="checkbox" disabled> When the scheduler restarts (always on)</label>
</fieldset>
EOF
$P examples/switch/switch.html "Switch" "Switch" "An on/off setting that takes effect at once: <input type=\"checkbox\" role=\"switch\">." <<EOF
<div class="stack center" data-width="narrow">
  <label class="cluster" data-justify="between"><span>Auto-close finished tasks after a day</span><input type="checkbox" role="switch" checked></label>
  <label class="cluster" data-justify="between"><span>Let agents read the logs share</span><input type="checkbox" role="switch"></label>
  <label class="cluster" data-justify="between"><span class="muted">Federation (off for this trial)</span><input type="checkbox" role="switch" disabled></label>
</div>
EOF
$P examples/radio/radio.html "Radio group" "Radio group and choice cards" "A fieldset of radios, and the same choice as cards: the whole card is the target; checked shows by a stronger border and the control." <<EOF
<form class="stack center" data-width="narrow">
  <fieldset class="radio-group"><legend>Risk</legend>
    <label><input type="radio" name="risk" value="low" checked> Low: read-only</label>
    <label><input type="radio" name="risk" value="medium"> Medium: changes a service</label>
    <label><input type="radio" name="risk" value="high"> High: root, or mail stops</label>
  </fieldset>
  <fieldset class="radio-group"><legend>VM size</legend>
  <div class="choice-cards">
    <label class="choice-card"><input type="radio" name="vm" value="s" checked><span><strong>Small</strong><span>2 vCPU, 4 GB</span></span></label>
    <label class="choice-card"><input type="radio" name="vm" value="m"><span><strong>Medium</strong><span>4 vCPU, 8 GB</span></span></label>
    <label class="choice-card"><input type="radio" name="vm" value="l"><span><strong>Large</strong><span>8 vCPU, 16 GB</span></span></label>
  </div></fieldset>
</form>
EOF
$P examples/slider/slider.html "Slider" "Slider" "<input type=\"range\"> with its value in an <output>." <<EOF
<div class="stack center" data-width="narrow">
  <div class="slider-field"><label for="sl-1">Budget per task</label><output for="sl-1" id="sl-1-out">\$2.00</output><input id="sl-1" type="range" min="0" max="10" step="0.5" value="2" aria-describedby="sl-1-out"></div>
  <div class="slider-field"><label for="sl-2">Turns before asking</label><output for="sl-2">20</output><input id="sl-2" type="range" min="5" max="50" value="20"></div>
  <div class="slider-field"><label for="sl-3">Disabled</label><output for="sl-3">3</output><input id="sl-3" type="range" min="0" max="10" value="3" disabled></div>
</div>
EOF
$P examples/label/label.html "Label" "Label" "Every control has a <label>: for= or wrapping; required and optional said in words." <<EOF
<form class="stack center" data-width="narrow">
  <div class="field"><label for="lb-1">Name <span class="muted">(required)</span></label><input id="lb-1" required></div>
  <div class="field"><label for="lb-2">Note <span class="muted">(optional)</span></label><input id="lb-2"></div>
  <label class="cluster"><input type="checkbox"> Wrapping label</label>
</form>
EOF
$P examples/otp/otp.html "Input OTP" "One-time code" "One real input (autocomplete=\"one-time-code\", inputmode numeric) drawn as six boxes, so paste, autofill and SMS codes just work." <<EOF
<form class="stack center" data-width="narrow">
  <div class="field"><label for="otp">Code from your authenticator</label><input id="otp" class="otp" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" value="4821"><p>6 digits.</p></div>
  <button data-variant="primary">Verify</button>
</form>
EOF
$P examples/field/layout.html "Field" "Form layout" "Fieldsets of fields with descriptions and errors; horizontal fields that stack in a narrow container." <<EOF
<form class="cq stack center" data-gap="xl" novalidate>
  <fieldset class="fieldset"><legend>Board</legend><p>Where its tasks run and who sees them.</p>
    <div class="field" data-orientation="horizontal"><label for="fl-name">Name</label><input id="fl-name" value="homelab"><p>Lower case, no spaces.</p></div>
    <div class="field" data-orientation="horizontal"><label for="fl-repo">Repository</label><input id="fl-repo" value="bruce/homelab"></div>
    <div class="field" data-orientation="horizontal"><label for="fl-limit">Tasks at once</label><input id="fl-limit" type="number" value="0" min="1" required><p class="error">At least 1.</p></div>
  </fieldset>
  <fieldset class="fieldset"><legend>Notifications</legend>
    <label class="cluster" data-justify="between"><span>Matrix</span><input type="checkbox" role="switch" checked></label>
    <label class="cluster" data-justify="between"><span>E-mail</span><input type="checkbox" role="switch"></label>
  </fieldset>
  <div class="actions"><button type="reset">Reset</button><button data-variant="primary">Save</button></div>
</form>
EOF

# ---- toggle, toggle group -------------------------------------------------------------
$P examples/toggle/toggle.html "Toggle" "Toggle" "A two-state button that is a checkbox underneath (posted with its form): plain and outline, with icons or words." <<EOF
<div class="stack">
  <div class="cluster"><label class="toggle" aria-label="Bold"><input type="checkbox" name="bold" checked>$I_BOLD</label><label class="toggle" aria-label="Italic"><input type="checkbox" name="italic">$I_ITALIC</label><label class="toggle" aria-label="Underline"><input type="checkbox" name="underline">$I_UNDERLINE</label></div>
  <div class="cluster"><label class="toggle" data-variant="outline"><input type="checkbox" name="mine" checked> Only mine</label><label class="toggle" data-variant="outline"><input type="checkbox" name="open"> Open only</label></div>
</div>
EOF
$P examples/toggle/toggle-group.html "Toggle group" "Toggle group" "A row of toggles: radios for one choice, checkboxes for several; plain or outline (joined)." <<EOF
<div class="stack">
  <div class="toggle-group" role="radiogroup" aria-label="Text alignment"><label class="toggle"><input type="radio" name="align" value="l" checked> Left</label><label class="toggle"><input type="radio" name="align" value="c"> Centre</label><label class="toggle"><input type="radio" name="align" value="r"> Right</label></div>
  <div class="toggle-group" data-variant="outline" role="group" aria-label="Formatting"><label class="toggle" aria-label="Bold"><input type="checkbox" checked>$I_BOLD</label><label class="toggle" aria-label="Italic"><input type="checkbox">$I_ITALIC</label><label class="toggle" aria-label="Underline"><input type="checkbox" checked>$I_UNDERLINE</label></div>
</div>
EOF

# ---- content ------------------------------------------------------------------------
$P examples/separator/separator.html "Separator" "Separator" "An <hr>, a labelled separator, and a vertical one between items in a row." <<EOF
<div class="stack center" data-width="narrow">
  <div><h3>CCPEED-uikit</h3><p class="muted text-sm">A native-first design system.</p></div>
  <hr>
  <div class="cluster text-sm"><a href="#">Docs</a><hr class="separator" data-orientation="vertical"><a href="#">Source</a><hr class="separator" data-orientation="vertical"><a href="#">Changelog</a></div>
  <p class="separator-label">or</p>
</div>
EOF
$P examples/typography/typography.html "Typography" "Prose" "Long text in <article class=\"prose\">: headings, a lead, lists, quotes, code, tables, links." <<EOF
<article class="prose center">
  <h1>Running agents safely</h1>
  <p class="lead">Every task gets its own VM, its own credentials, and a person who decides what it may touch.</p>
  <h2>The boundary</h2>
  <p>An agent can read what its task needs. To change anything outside its VM it asks, and the request says <strong>what</strong>, <strong>where</strong> and <strong>why</strong>. See <a href="#">the design</a>.</p>
  <blockquote><p>A grant that nobody remembers giving is a grant nobody can revoke.</p></blockquote>
  <h3>What a request holds</h3>
  <ul><li>The command, exactly as it will run.</li><li>The host and the user it runs as.</li><li>How long the grant lasts.</li></ul>
  <p>Grants are checked by the broker, not the agent: <code>broker check --task t-01</code>.</p>
  <table><thead><tr><th>Risk</th><th>Decided by</th></tr></thead><tbody><tr><td>Low</td><td>A rule</td></tr><tr><td>High</td><td>A person, with a passkey</td></tr></tbody></table>
  <p class="small muted">Last changed 14 December 2026.</p>
</article>
EOF
$P examples/scroll-area/scroll-area.html "Scroll area" "Scroll area" "A bounded region that scrolls with a thin scrollbar; focusable and labelled so a keyboard can scroll it. Vertical and sideways." <<EOF
<div class="stack center" data-width="narrow">
  <div class="scroll-area" data-height="sm" tabindex="0" role="region" aria-label="Hosts"><ul class="stack" data-gap="sm">
    <li class="item" data-size="sm">agents</li><li class="item" data-size="sm">authentik</li><li class="item" data-size="sm">browser</li><li class="item" data-size="sm">caddy</li><li class="item" data-size="sm">fileserver</li><li class="item" data-size="sm">forgejo</li><li class="item" data-size="sm">hass</li><li class="item" data-size="sm">mail</li><li class="item" data-size="sm">matrix</li><li class="item" data-size="sm">runner</li><li class="item" data-size="sm">ups</li><li class="item" data-size="sm">wordpress</li>
  </ul></div>
  <div class="scroll-area" data-axis="x" tabindex="0" role="region" aria-label="Tags"><div class="cluster" data-gap="lg"><span class="tag">nixos</span><span class="tag">proxmox</span><span class="tag">caddy</span><span class="tag">authentik</span><span class="tag">matrix</span><span class="tag">forgejo</span><span class="tag">sops</span><span class="tag">zfs</span><span class="tag">wireguard</span><span class="tag">frigate</span><span class="tag">home-assistant</span><span class="tag">roon</span></div></div>
</div>
EOF
$P examples/item/item.html "Item" "Item" "A row of media, title, description and actions: a settings line, a list entry. Plain, outline, muted; grouped with dividers." <<EOF
<div class="stack center" data-width="narrow">
  <div class="item" data-variant="outline"><div class="item-media" data-variant="icon">$I_KEY</div><div class="item-content"><div class="item-title">Passkey</div><div class="item-description">Asked again before a high-risk decision.</div></div><div class="item-actions"><button data-size="sm">Manage</button></div></div>
  <div class="item-group" data-variant="outline">
    <a class="item" href="#"><span class="avatar" aria-hidden="true">BC</span><div class="item-content"><div class="item-title">Bruce Cooper</div><div class="item-description">Owner</div></div><div class="item-actions">$I_RIGHT</div></a>
    <a class="item" href="#"><span class="avatar" aria-hidden="true">MC</span><div class="item-content"><div class="item-title">Melissa Cameron</div><div class="item-description">Can raise tasks</div></div><div class="item-actions">$I_RIGHT</div></a>
  </div>
  <div class="item" data-variant="muted"><div class="item-content"><div class="item-title">Weekly review <span class="badge" data-variant="secondary">Monday</span></div><div class="item-description">The investigator reviews one area of one repository.</div></div></div>
</div>
EOF
$P examples/kbd/kbd.html "Kbd" "Keyboard keys" "<kbd> for keys, a group for chords; shown only where there is a keyboard (.only-keyboard)." <<EOF
<div class="stack">
  <p>Open the command palette: <span class="kbd-group"><kbd>Ctrl</kbd><span>+</span><kbd>K</kbd></span></p>
  <p>Focus the composer: <kbd>/</kbd> · Show shortcuts: <kbd>?</kbd> · Send: <kbd>Enter</kbd></p>
</div>
EOF
$P examples/description-list/description-list.html "Description list" "Description list" "Label and value pairs in a <dl class=\"description-list\">, divided; one column in a narrow container." <<EOF
<div class="cq center">
<dl class="description-list">
  <dt>Task</dt><dd>Why did the nightly backup report not arrive?</dd>
  <dt>Board</dt><dd>homelab</dd>
  <dt>State</dt><dd><span class="badge" data-state="needs-input">Needs input</span></dd>
  <dt>VM</dt><dd><code>aae-t-01JF3K2Q8ZB7</code> (2 vCPU, 4 GB)</dd>
  <dt>Raised</dt><dd>$(t 2026-12-14T01:30:00Z "09:30") by Bruce</dd>
</dl>
</div>
EOF
$P examples/stat/stat.html "Stat" "Stat tiles" "A label, a big number and how it moved (an arrow and words; red only when it is bad), with an optional sparkline." <<EOF
<div class="stats">
  <div class="stat"><div class="stat-label">Tasks this week $I_LIST</div><div class="stat-value">23</div><div class="stat-delta" data-trend="up">8 more than last week</div></div>
  <div class="stat"><div class="stat-label">Median time to done $I_CLOCK</div><div class="stat-value">41 min</div><div class="stat-delta" data-trend="down">6 min faster</div></div>
  <div class="stat"><div class="stat-label">Spend $I_CHART</div><div class="stat-value">\$18.40</div><div class="stat-delta" data-trend="up" data-tone="bad">Over the \$15 budget</div>
    <svg class="sparkline" viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label="Spend per day, rising"><polyline points="0,20 14,18 28,19 42,14 57,15 71,9 85,8 100,3"/></svg></div>
  <div class="stat"><div class="stat-label">Approvals waiting $I_SHIELD</div><div class="stat-value">2</div><div class="stat-delta">Oldest 22 min</div></div>
</div>
EOF
$P examples/timeline/timeline.html "Timeline" "Activity feed" "An ordered list of what happened, newest last: a marker (an icon, or a state dot), a title with its time, and detail." <<EOF
<ol class="timeline center" data-width="narrow">
  <li><span class="timeline-marker">$I_PLUS</span><div class="timeline-title">Raised by Bruce $(t 2026-12-14T01:30:00Z "09:30")</div><div class="timeline-body">Why did the nightly backup report not arrive?</div></li>
  <li><span class="timeline-marker" data-state="working"></span><div class="timeline-title">Working $(t 2026-12-14T01:31:00Z "09:31")</div><div class="timeline-body">Run 1 started on a fresh VM.</div></li>
  <li><span class="timeline-marker">$I_TOOL</span><div class="timeline-title">Read PBS's journal $(t 2026-12-14T01:35:00Z "09:35")</div><div class="timeline-body"><code>journalctl -u proxmox-backup</code></div></li>
  <li><span class="timeline-marker" data-state="needs-input"></span><div class="timeline-title">Asked a question $(t 2026-12-14T01:44:00Z "09:44")</div><div class="timeline-body">PBS's job e-mail, or the weekly summary?</div></li>
</ol>
EOF
$P examples/stepper/stepper.html "Stepper" "Stepper" "Steps of a process as an ordered list: done, the current one (aria-current=\"step\"), and to come. Vertical in a narrow container." <<EOF
<div class="cq stack" data-gap="xl">
  <ol class="stepper" aria-label="Deploy"><li data-state="done"><span>Build</span></li><li data-state="done"><span>Switch</span></li><li aria-current="step"><span>Health check</span></li><li><span>Release</span></li></ol>
  <ol class="stepper" data-orientation="vertical" aria-label="Set up a board"><li data-state="done"><span>Name it</span></li><li aria-current="step"><span>Connect its repository</span></li><li><span>Invite people</span></li></ol>
</div>
EOF
$P examples/tree/tree.html "Tree view" "Tree view" "Nested lists of <details> (folders) and links (files): native disclosure, Enter or Space to open, one tab stop per row." <<EOF
<nav aria-label="Files" class="center" data-width="narrow">
<ul class="tree">
  <li><details open><summary>$I_FOLDER hosts</summary><ul>
    <li><details open><summary>$I_FOLDER mail</summary><ul><li><a href="#" aria-current="page">$I_FILE default.nix</a></li><li><a href="#">$I_FILE postfix.nix</a></li></ul></details></li>
    <li><details><summary>$I_FOLDER runner</summary><ul><li><a href="#">$I_FILE default.nix</a></li></ul></details></li>
  </ul></details></li>
  <li><details><summary>$I_FOLDER modules</summary><ul><li><a href="#">$I_FILE lxc.nix</a></li></ul></details></li>
  <li><a href="#">$I_FILE flake.nix</a></li>
</ul>
</nav>
EOF
$P examples/inbox/inbox.html "Notification list" "Inbox" "Notifications: unread ones carry a dot and a bolder title (and say so to screen readers); each is a link to what it is about." <<EOF
<ul class="inbox center" data-width="narrow">
  <li data-unread><a href="#"><span class="inbox-title"><span class="sr-only">Unread: </span>The agent asks which report you meant</span>$(t 2026-12-14T01:44:00Z "09:44")<span class="inbox-body">Why did the nightly backup report not arrive?</span></a></li>
  <li data-unread><a href="#"><span class="inbox-title"><span class="sr-only">Unread: </span>Approval needed: restart postfix on mail</span>$(t 2026-12-14T01:55:00Z "09:55")<span class="inbox-body">High risk · as root</span></a></li>
  <li><a href="#"><span class="inbox-title">Done: Renew the certificate for aae.8bitcloud.com</span>$(t 2026-12-13T09:00:00Z "13 Dec")<span class="inbox-body">Accepted by Bruce.</span></a></li>
</ul>
EOF
$P examples/diff/diff.html "Diff view" "Diff" "A unified diff, server-rendered: each line marked +, - or space (not only by colour), hunks muted, the file and its counts above." <<EOF
<figure class="diff">
  <figcaption>hosts/mail/postfix.nix <span class="diff-stat">+2 −1</span></figcaption>
  <pre tabindex="0" aria-label="Changes to hosts/mail/postfix.nix"><span data-op="hunk">@@ -12,6 +12,7 @@ services.postfix = {</span>
<span data-op="ctx">   enable = true;</span>
<span data-op="ctx">   hostname = "mail.8bitcloud.com";</span>
<span data-op="del">-  relayHost = "email-smtp.us-east-1.amazonaws.com";</span>
<span data-op="add">+  relayHost = "email-smtp.ap-southeast-2.amazonaws.com";</span>
<span data-op="add">+  relayPort = 587;</span>
<span data-op="ctx">   config.smtp_tls_security_level = "encrypt";</span></pre>
</figure>
EOF
$P examples/page-header/page-header.html "Page header" "Page header" "A page's title row: breadcrumb, title and description, and its actions (which wrap below on a narrow screen)." <<EOF
<header class="page-header">
  <div>
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="#">Boards</a></li><li><a aria-current="page">homelab</a></li></ol></nav>
    <h1 class="text-lg">homelab</h1>
    <p>6 tasks · 2 waiting on you</p>
  </div>
  <div class="actions"><button>$I_SETTINGS Settings</button><button data-variant="primary">$I_PLUS New task</button></div>
</header>
EOF
$P examples/rating/rating.html "Rating" "Rating" "Radios, styled as stars: a native group (arrow keys move), posted with its form; the chosen value is said by its label." <<EOF
<form class="stack">
  <fieldset class="rating"><legend>How useful was this answer?</legend>
    <input type="radio" id="r5" name="rating" value="5"><label for="r5"><span class="sr-only">5 stars</span></label>
    <input type="radio" id="r4" name="rating" value="4" checked><label for="r4"><span class="sr-only">4 stars</span></label>
    <input type="radio" id="r3" name="rating" value="3"><label for="r3"><span class="sr-only">3 stars</span></label>
    <input type="radio" id="r2" name="rating" value="2"><label for="r2"><span class="sr-only">2 stars</span></label>
    <input type="radio" id="r1" name="rating" value="1"><label for="r1"><span class="sr-only">1 star</span></label>
  </fieldset>
  <p class="muted text-sm">How useful was this answer?</p>
</form>
EOF
$P examples/progress/progress.html "Progress" "Progress and meter" "The native <progress> (with a value, and indeterminate) and <meter> (a measure in a range, coloured by its optimum)." <<EOF
<div class="stack center" data-width="narrow">
  <div><div class="progress-label"><label for="pr-1">Uploading report.pdf</label><span>40%</span></div><progress id="pr-1" max="100" value="40">40%</progress></div>
  <div><div class="progress-label"><label for="pr-2">Starting the VM</label><span>…</span></div><progress id="pr-2">Starting</progress></div>
  <div><div class="progress-label"><label for="me-1">Disk on tank2</label><span>62%</span></div><meter id="me-1" min="0" max="100" low="70" high="90" optimum="20" value="62">62%</meter></div>
  <div><div class="progress-label"><label for="me-2">Budget used</label><span>94%</span></div><meter id="me-2" min="0" max="100" low="70" high="90" optimum="20" value="94">94%</meter></div>
</div>
EOF
$P examples/spinner/spinner.html "Spinner" "Spinner" "A spinner in four sizes with role=status and a label; it inherits the text colour." <<EOF
<div class="cluster" data-gap="lg">
  <span class="spinner" data-size="sm" role="status" aria-label="Loading"></span>
  <span class="spinner" role="status" aria-label="Loading"></span>
  <span class="spinner" data-size="lg" role="status" aria-label="Loading"></span>
  <span class="spinner" data-size="xl" role="status" aria-label="Loading"></span>
  <span class="cluster muted text-sm"><span class="spinner" aria-hidden="true"></span>Connecting to the scheduler…</span>
</div>
EOF
$P examples/chart/chart.html "Chart" "Bar, line and bar list" "Charts without a library: server-rendered SVG (geometry in attributes, colour from the tokens), each with a text alternative, and a bar list of native <meter>s." <<EOF
<div class="grid" data-min="lg">
  <figure class="chart card"><figcaption>Tasks per day</figcaption>
    <svg viewBox="0 0 320 160" role="img" aria-labelledby="bc-desc"><desc id="bc-desc">Tasks per day, Monday to Sunday: 3, 5, 2, 6, 4, 1, 2.</desc>
      <g class="grid"><line x1="24" x2="320" y1="10" y2="10"/><line x1="24" x2="320" y1="53" y2="53"/><line x1="24" x2="320" y1="97" y2="97"/><line x1="24" x2="320" y1="140" y2="140"/></g>
      <g class="axis"><text x="0" y="14">6</text><text x="0" y="57">4</text><text x="0" y="101">2</text><text x="0" y="144">0</text></g>
      <rect class="bar" x="34" y="75" width="28" height="65" rx="3"/><rect class="bar" x="76" y="32" width="28" height="108" rx="3"/><rect class="bar" x="118" y="97" width="28" height="43" rx="3"/><rect class="bar" x="160" y="10" width="28" height="130" rx="3"/><rect class="bar" x="202" y="53" width="28" height="87" rx="3"/><rect class="bar" x="244" y="118" width="28" height="22" rx="3"/><rect class="bar" x="286" y="97" width="28" height="43" rx="3"/>
      <g class="axis"><text x="40" y="156">Mon</text><text x="82" y="156">Tue</text><text x="124" y="156">Wed</text><text x="166" y="156">Thu</text><text x="209" y="156">Fri</text><text x="252" y="156">Sat</text><text x="292" y="156">Sun</text></g>
    </svg></figure>
  <figure class="chart card"><figcaption>Spend this week</figcaption>
    <svg viewBox="0 0 320 160" role="img" aria-labelledby="lc-desc"><desc id="lc-desc">Spend per day rising from \$0.80 on Monday to \$4.10 on Sunday.</desc>
      <g class="grid"><line x1="0" x2="320" y1="20" y2="20"/><line x1="0" x2="320" y1="80" y2="80"/><line x1="0" x2="320" y1="140" y2="140"/></g>
      <path class="area" d="M0 130 L53 120 L107 124 L160 96 L213 100 L267 62 L320 34 L320 140 L0 140 Z"/>
      <polyline class="line" points="0,130 53,120 107,124 160,96 213,100 267,62 320,34"/>
      <circle class="dot" cx="320" cy="34" r="3.5"/>
    </svg></figure>
  <figure class="chart card"><figcaption>Time by host</figcaption>
    <div class="bar-list"><span>mail</span><meter min="0" max="100" value="80" aria-label="mail: 48 minutes">80</meter><span>48 min</span><span>runner</span><meter min="0" max="100" value="45" aria-label="runner: 27 minutes">45</meter><span>27 min</span><span>agents</span><meter min="0" max="100" value="20" aria-label="agents: 12 minutes">20</meter><span>12 min</span></div>
  </figure>
</div>
EOF

# ---- navigation -----------------------------------------------------------------------
$P examples/pagination/pagination.html "Pagination" "Pagination" "Pages as links: previous, numbers (the current one aria-current), an ellipsis, next; disabled ends have no href." <<EOF
<nav class="pagination" aria-label="Pages">
  <a href="?page=1" aria-label="Previous page">$I_LEFT<span class="only-wide">Previous</span></a>
  <a href="?page=1">1</a><a aria-current="page">2</a><a href="?page=3">3</a>
  <span class="pagination-ellipsis" aria-hidden="true">…</span>
  <a href="?page=9">9</a>
  <a href="?page=3" aria-label="Next page"><span class="only-wide">Next</span>$I_RIGHT</a>
</nav>
EOF
$P examples/nav-menu/nav-menu.html "Navigation menu" "Navigation menu" "A site's top navigation: links, and buttons that open a panel of links (a popover anchored to its button). No script." <<EOF
<nav aria-label="Main">
  <ul class="nav-menu">
    <li><a href="#" aria-current="page">Overview</a></li>
    <li><button type="button" popovertarget="nm-boards">Boards</button>
      <div popover id="nm-boards" class="popover nav-panel">
        <a href="#"><strong>homelab</strong><span>The house's infrastructure.</span></a>
        <a href="#"><strong>melissacameron.net</strong><span>Melissa's website.</span></a>
        <a href="#"><strong>CCPEED-uikit</strong><span>This design system.</span></a>
      </div></li>
    <li><a href="#">Approvals</a></li>
    <li><a href="#">Settings</a></li>
  </ul>
</nav>
EOF
$P examples/menubar/menubar.html "Menubar" "Menubar" "Menu buttons in a row, each opening its menu; ←/→ move between them (and between open menus), ↓ opens, ↑/↓ move inside (<ccp-menubar>, <ccp-menu>). A <ccp-toolbar> moves between its buttons with ←/→." <<EOF
<ccp-menubar class="menubar" role="toolbar" aria-label="Editor">
  <div class="menubar-item"><button type="button" popovertarget="mb-file">File</button>
    <ccp-menu popover id="mb-file" class="menu"><button type="button">New task <kbd>N</kbd></button><button type="button">Open board…</button><hr><button type="button">Export</button></ccp-menu></div>
  <div class="menubar-item"><button type="button" popovertarget="mb-edit">Edit</button>
    <ccp-menu popover id="mb-edit" class="menu"><button type="button">Undo</button><button type="button">Redo</button><hr><button type="button">Find… <kbd>/</kbd></button></ccp-menu></div>
  <div class="menubar-item"><button type="button" popovertarget="mb-view">View</button>
    <ccp-menu popover id="mb-view" class="menu"><label><input type="checkbox" checked> Show done</label><label><input type="checkbox"> Compact</label></ccp-menu></div>
</ccp-menubar>
<ccp-toolbar role="toolbar" aria-label="Formatting" class="mt-2">
  <button type="button" data-variant="ghost" data-size="icon" aria-label="Bold">$I_BOLD</button><button type="button" data-variant="ghost" data-size="icon" aria-label="Italic">$I_ITALIC</button><button type="button" data-variant="ghost" data-size="icon" aria-label="Underline">$I_UNDERLINE</button>
</ccp-toolbar>
EOF

# ---- overlays ---------------------------------------------------------------------------
$P examples/menu/dropdown.html "Menu" "Dropdown with labels and options" "A dropdown with a label, items with shortcuts, checkbox options, and a destructive item." <<EOF
<button type="button" popovertarget="dd" id="open-dropdown">Bruce $I_DOWN</button>
<ccp-menu popover id="dd" class="menu">
  <div class="menu-label">bruce@8bitcloud.com</div>
  <a href="#">$I_USER Profile</a>
  <a href="#">$I_SETTINGS Settings <kbd>,</kbd></a>
  <hr>
  <label><input type="checkbox" checked> Show done tasks</label>
  <label><input type="checkbox"> Compact rows</label>
  <hr>
  <button type="button" data-variant="destructive">$I_LOGOUT Sign out</button>
</ccp-menu>
EOF
$P examples/popover/popover.html "Popover" "Popover" "A free-form panel anchored to its button (a popover with class=\"popover\"): here, a small form." <<EOF
<button type="button" popovertarget="pv" id="open-popover">$I_SETTINGS Limits</button>
<div popover id="pv" class="popover" aria-labelledby="pv-title">
  <div><h3 id="pv-title" class="text-sm">Limits</h3><p class="muted text-sm">For new tasks on homelab.</p></div>
  <form class="stack" data-gap="sm"><div class="field" data-orientation="horizontal"><label for="pv-b">Budget</label><input id="pv-b" value="\$2.00"></div><div class="field" data-orientation="horizontal"><label for="pv-t">Turns</label><input id="pv-t" type="number" value="20"></div></form>
</div>
EOF
$P examples/hover-card/hover-card.html "Hover card" "Hover card" "A preview on hover or focus with a mouse (<ccp-tooltip class=hover-card>), kept open while the pointer is over it; by touch the link just goes." <<EOF
<p>Raised by <a href="#" data-tooltip="hc-bruce" id="hc-link">@bruce</a> on the board homelab.</p>
<ccp-tooltip popover="manual" id="hc-bruce" class="hover-card"><span class="avatar" data-size="lg" aria-hidden="true">BC</span><div class="stack" data-gap="xs"><strong>Bruce Cooper</strong><span class="muted">Owner of homelab. 23 tasks this week.</span><span class="muted text-xs">Joined October 2026</span></div></ccp-tooltip>
EOF
$P examples/context-menu/context-menu.html "Context menu" "Context menu" "Right-click (or Shift+F10, or the Menu key) opens a menu at the pointer (<ccp-context-menu>). The same actions are always in a visible menu too." <<EOF
<ccp-context-menu menu="ctx" class="card" tabindex="0" id="ctx-area" aria-label="Task: Rotate the mail relay's DKIM key (context menu with Shift+F10)">
  <header><h3>Rotate the mail relay's DKIM key</h3><p>Right-click this card, or focus it and press Shift+F10.</p></header>
  <footer class="cluster"><button type="button" popovertarget="ctx" data-size="sm">Actions $I_DOWN</button></footer>
</ccp-context-menu>
<ccp-menu popover id="ctx" class="menu"><button type="button">$I_EDIT Rename</button><button type="button">$I_COPY Copy link</button><hr><button type="button" data-variant="destructive">$I_TRASH Abandon</button></ccp-menu>
EOF
$P examples/command/command.html "Command palette" "Command palette" "Ctrl/Cmd+K opens a dialog to search and run commands: typing filters, ↑/↓ move, Enter runs (<ccp-command>)." <<EOF
<button type="button" commandfor="cmdk" command="show-modal" id="open-command">$I_SEARCH Search… <span class="kbd-group only-keyboard"><kbd>Ctrl</kbd><kbd>K</kbd></span></button>
<dialog data-ccp-dialog id="cmdk" class="command" closedby="any" aria-label="Command palette">
  <ccp-command shortcut="k">
    <div class="command-input">$I_SEARCH<input type="text" aria-label="Search commands" placeholder="Type a command or search…"></div>
    <div class="command-list" role="listbox" aria-label="Commands">
      <p class="command-empty" hidden>No results.</p>
      <div role="group" aria-labelledby="cg-1"><div id="cg-1" class="command-group-label">Tasks</div>
        <a role="option" href="#new">$I_PLUS New task <kbd>N</kbd></a>
        <a role="option" href="#waiting" data-keywords="inbox approvals">$I_INBOX Waiting on me</a></div>
      <div role="group" aria-labelledby="cg-2"><div id="cg-2" class="command-group-label">Boards</div>
        <a role="option" href="#homelab">$I_BOARD homelab</a>
        <a role="option" href="#mc">$I_BOARD melissacameron.net</a></div>
      <div role="group" aria-labelledby="cg-3"><div id="cg-3" class="command-group-label">Settings</div>
        <a role="option" href="#settings">$I_SETTINGS Settings</a>
        <a role="option" href="#signout">$I_LOGOUT Sign out</a></div>
    </div>
  </ccp-command>
</dialog>
EOF
$P examples/combobox/combobox.html "Combobox" "Combobox" "An input that filters a list to pick from (<ccp-combobox>): typing filters, ↑/↓ move, Enter picks; posts the value in a hidden input. Without script, a native <datalist>." <<EOF
<form class="stack center" data-width="narrow">
  <div class="field"><label for="cb-host">Host</label>
    <ccp-combobox>
      <input id="cb-host" list="cb-hosts-native" placeholder="Choose a host" aria-describedby="cb-hint">
      <input type="hidden" name="host">
      <datalist id="cb-hosts-native"><option value="agents"></option><option value="caddy"></option><option value="fileserver"></option><option value="mail"></option><option value="runner"></option></datalist>
      <div popover="manual" class="combobox-list" role="listbox" aria-label="Hosts">
        <div role="option" data-value="agents">agents</div><div role="option" data-value="authentik">authentik</div><div role="option" data-value="caddy">caddy</div><div role="option" data-value="fileserver">fileserver</div><div role="option" data-value="forgejo">forgejo</div><div role="option" data-value="mail">mail</div><div role="option" data-value="matrix">matrix</div><div role="option" data-value="runner">runner</div>
      </div>
    </ccp-combobox>
    <p id="cb-hint">Type to filter.</p></div>
</form>
EOF

# A month of days, Monday first, as the server would render it.
cal() { # cal ID PRESSED-DATE
python3 - "$1" "$2" <<'PY'
import sys, datetime as d
cid, pressed = sys.argv[1], sys.argv[2]
first = d.date(2026, 12, 1); start = first - d.timedelta(days=first.weekday())
rows = []
for w in range(5):
    cells = []
    for i in range(7):
        day = start + d.timedelta(days=w * 7 + i)
        attrs = [f'data-date="{day.isoformat()}"', f'aria-label="{day.strftime("%A %-d %B %Y")}"']
        if day.month != 12: attrs.append("data-outside")
        if day == d.date(2026, 12, 14): attrs.append('aria-current="date"')
        attrs.append(f'aria-pressed="{"true" if day.isoformat() == pressed else "false"}"')
        cells.append(f'<td><button type="button" {" ".join(attrs)}>{day.day}</button></td>')
    rows.append("<tr>" + "".join(cells) + "</tr>")
print(f'''<div class="calendar"><header><a class="btn" data-variant="ghost" data-size="icon-sm" href="?month=2026-11" aria-label="November 2026">‹</a><strong id="{cid}-m">December 2026</strong><a class="btn" data-variant="ghost" data-size="icon-sm" href="?month=2027-01" aria-label="January 2027">›</a></header>
<table aria-labelledby="{cid}-m"><thead><tr><th scope="col" abbr="Monday">Mo</th><th scope="col" abbr="Tuesday">Tu</th><th scope="col" abbr="Wednesday">We</th><th scope="col" abbr="Thursday">Th</th><th scope="col" abbr="Friday">Fr</th><th scope="col" abbr="Saturday">Sa</th><th scope="col" abbr="Sunday">Su</th></tr></thead>
<tbody>{"".join(rows)}</tbody></table></div>''')
PY
}

# ---- calendar, date picker, carousel ----------------------------------------------------------
$P examples/calendar/calendar.html "Calendar" "Calendar" "A month rendered by the server; <ccp-calendar> makes the days one tab stop with arrow keys and writes the picked day to its input. Months are links." <<EOF
<form class="stack">
<ccp-calendar for="cal-day">
$(cal cal1 2026-12-18)
</ccp-calendar>
<input type="hidden" id="cal-day" name="day" value="2026-12-18">
</form>
EOF
$P examples/date-picker/date-picker.html "Date picker" "Date picker" "The native date input (the phone's own picker, typing on a desktop), and the same field with a calendar in a popover (<ccp-calendar>)." <<EOF
<form class="stack center" data-width="narrow">
  <div class="field"><label for="dp-native">Due (native)</label><input id="dp-native" type="date" name="due" value="2026-12-18"></div>
  <div class="field date-picker"><label for="dp-due">Due (with a calendar)</label>
    <div class="input-group"><input id="dp-due" name="due2" value="2026-12-18" inputmode="numeric" pattern="\d{4}-\d{2}-\d{2}" aria-describedby="dp-hint"><button type="button" data-size="icon" popovertarget="dp-pop" aria-label="Choose a date">$I_CAL</button></div>
    <p id="dp-hint">YYYY-MM-DD</p>
    <div popover id="dp-pop" class="popover" data-align="end"><ccp-calendar for="dp-due">
$(cal cal2 2026-12-18)
    </ccp-calendar></div>
  </div>
</form>
EOF
$P examples/carousel/carousel.html "Carousel" "Carousel" "A scroll-snapping row (swipe, trackpad, or arrow keys on the focused track); previous and next buttons and a position from <ccp-carousel>." <<EOF
<ccp-carousel role="region" class="carousel cq" data-per-view="2" aria-roledescription="carousel" aria-label="Recent screenshots">
  <ul class="carousel-track" tabindex="0" aria-label="Slides">
    <li aria-roledescription="slide" aria-label="1 of 4"><div class="card"><header><h3>Task list</h3><p>Needs input first.</p></header><div class="aspect"><svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="currentColor" opacity="0.06"/><rect x="10" y="12" width="90" height="8" rx="2" fill="currentColor" opacity="0.2"/><rect x="10" y="30" width="140" height="6" rx="2" fill="currentColor" opacity="0.12"/><rect x="10" y="44" width="140" height="6" rx="2" fill="currentColor" opacity="0.12"/></svg></div></div></li>
    <li aria-roledescription="slide" aria-label="2 of 4"><div class="card"><header><h3>Conversation</h3><p>A log, not a chat.</p></header><div class="aspect"><svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="currentColor" opacity="0.06"/><rect x="10" y="12" width="40" height="5" rx="2" fill="currentColor" opacity="0.25"/><rect x="10" y="22" width="130" height="6" rx="2" fill="currentColor" opacity="0.12"/></svg></div></div></li>
    <li aria-roledescription="slide" aria-label="3 of 4"><div class="card"><header><h3>Approval</h3><p>What, where, why.</p></header><div class="aspect"><svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="currentColor" opacity="0.06"/><rect x="10" y="60" width="36" height="12" rx="3" fill="currentColor" opacity="0.4"/></svg></div></div></li>
    <li aria-roledescription="slide" aria-label="4 of 4"><div class="card"><header><h3>Board</h3><p>Columns by state.</p></header><div class="aspect"><svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="currentColor" opacity="0.06"/><rect x="10" y="10" width="40" height="70" rx="3" fill="currentColor" opacity="0.1"/><rect x="60" y="10" width="40" height="70" rx="3" fill="currentColor" opacity="0.1"/><rect x="110" y="10" width="40" height="70" rx="3" fill="currentColor" opacity="0.1"/></svg></div></div></li>
  </ul>
  <div class="carousel-controls"><button type="button" data-size="icon" data-carousel="prev" aria-label="Previous slide">$I_LEFT</button><span class="carousel-status" aria-live="polite">1 of 4</span><button type="button" data-size="icon" data-carousel="next" aria-label="Next slide">$I_RIGHT</button></div>
</ccp-carousel>
EOF

# ---- data table --------------------------------------------------------------------------------
row() { # id title state-attr state-word host minutes
  echo "<tr><td><input type=\"checkbox\" data-select-row name=\"task\" value=\"$1\" aria-label=\"Select $2\"></td><td data-label=\"Task\">$2</td><td data-label=\"State\" data-value=\"$3\"><span class=\"badge\" data-state=\"$3\">$4</span></td><td data-label=\"Host\">$5</td><td data-label=\"Time\" data-value=\"$6\">$6 min</td></tr>"
}
$P examples/data-table/data-table.html "Data table" "Data table" "A server-rendered table with sorting, a filter, column filters, pages, row selection (real checkboxes, posted by the form) and column visibility (<ccp-data-table>, <ccp-sortable-table>)." <<EOF
<form method="post" action="/example/tasks/bulk">
<ccp-data-table page-size="5">
  <div class="data-table-toolbar">
    <input type="search" data-table-filter aria-label="Filter tasks" placeholder="Filter tasks">
    <ccp-menu popover id="dt-state" class="menu" data-align="start"><div class="menu-label">State</div><label><input type="checkbox" data-table-facet="2" value="needs-input"> Needs input</label><label><input type="checkbox" data-table-facet="2" value="working"> Working</label><label><input type="checkbox" data-table-facet="2" value="done-accepted"> Done</label><label><input type="checkbox" data-table-facet="2" value="done-abandoned"> Abandoned</label></ccp-menu>
    <button type="button" popovertarget="dt-cols" data-size="sm">Columns $I_DOWN</button>
    <ccp-menu popover id="dt-cols" class="menu" data-align="end"><div class="menu-label">Show columns</div><label><input type="checkbox" data-column="2" checked> State</label><label><input type="checkbox" data-column="3" checked> Host</label><label><input type="checkbox" data-column="4" checked> Time</label></ccp-menu>
    <span data-selected-count aria-live="polite"></span>
  </div>
  <ccp-sortable-table><div class="table-wrap" data-stack>
  <table>
    <thead><tr><th scope="col"><input type="checkbox" data-select-all aria-label="Select all shown"></th><th scope="col" data-sort="text">Task</th><th scope="col" data-sort="text">State</th><th scope="col" data-sort="text">Host</th><th scope="col" data-sort="number">Time</th></tr></thead>
    <tbody>
$(row t1 "Why did the nightly backup report not arrive?" needs-input "Needs input" pbs 30)
$(row t2 "Add a DNS record for wp.8bitcloud.com" needs-input "Needs input" unifi 52)
$(row t3 "Rotate the mail relay's DKIM key" working Working mail 14)
$(row t4 "Upgrade Immich to 2.4" working Working immich 48)
$(row t5 "Renew the certificate for aae.8bitcloud.com" done-accepted "Done" runner 9)
$(row t6 "Try Ionic for the page" done-abandoned "Abandoned" agents 75)
$(row t7 "Tune the ZFS write throttle" done-accepted "Done" pve 120)
$(row t8 "Move Frigate to the Coral TPU" done-accepted "Done" nvr 95)
    </tbody>
  </table>
  </div></ccp-sortable-table>
  <div class="data-table-footer"><span data-table-summary></span><nav class="pagination" data-table-pages aria-label="Pages"></nav></div>
</ccp-data-table>
<div class="actions"><button name="action" value="close">Close selected</button></div>
</form>
EOF

# ---- resizable -------------------------------------------------------------------------------------
$P examples/resizable/resizable.html "Resizable" "Resizable panels" "Panels with a draggable divider (role=separator, focusable, arrow keys move it 5%) from <ccp-resizable>; horizontal and vertical." <<EOF
<div class="stack">
  <ccp-resizable class="resizable">
    <section class="stack" data-gap="sm"><h3 class="text-sm">Tasks</h3><p class="muted text-sm">The list.</p></section>
    <div class="resize-handle" role="separator" tabindex="0" aria-label="Resize the task list" aria-valuemin="20" aria-valuemax="80" aria-valuenow="35"></div>
    <section class="stack" data-gap="sm"><h3 class="text-sm">Conversation</h3><p class="muted text-sm">The selected task.</p></section>
  </ccp-resizable>
  <ccp-resizable class="resizable" data-orientation="vertical">
    <section><p class="muted text-sm">Editor</p></section>
    <div class="resize-handle" role="separator" tabindex="0" aria-label="Resize the editor" aria-valuemin="20" aria-valuemax="80" aria-valuenow="60"></div>
    <section><p class="muted text-sm">Terminal</p></section>
  </ccp-resizable>
</div>
EOF

# ---- upload, tags ----------------------------------------------------------------------------------
$P examples/upload/dropzone.html "File upload" "Dropzone" "A real file input inside a label: click, keyboard or drop files on it (<ccp-dropzone> highlights and lists them)." <<EOF
<form class="stack center" data-width="narrow" method="post" enctype="multipart/form-data" action="/example/t/t-01/attach">
  <ccp-dropzone>
  <label class="dropzone">$I_UPLOAD<strong>Drop files here, or choose them</strong><span>Logs and screenshots, up to 20 MB each</span><input type="file" name="files" multiple></label>
  <ul class="dropzone-files" aria-label="Chosen files"></ul>
  </ccp-dropzone>
  <div class="actions"><button data-variant="primary">Attach</button></div>
</form>
EOF
$P examples/tags/tags.html "Tag input" "Tag input" "Type a label and Enter (or a comma) to add it; Backspace removes the last; each tag posts as its own field (<ccp-tags>). Without script, a comma-separated field." <<EOF
<form class="stack center" data-width="narrow">
  <div class="field"><label for="tg-in">Labels</label>
  <ccp-tags name="labels"><div class="tag-input">
    <span class="tag">nixos<input type="hidden" name="labels" value="nixos"><button type="button" aria-label="Remove nixos">×</button></span>
    <span class="tag">mail<input type="hidden" name="labels" value="mail"><button type="button" aria-label="Remove mail">×</button></span>
    <input id="tg-in" name="labels" placeholder="Add a label" aria-describedby="tg-hint">
  </div></ccp-tags>
  <p id="tg-hint">Enter or comma to add.</p></div>
</form>
EOF
# ---- kanban with swimlanes ------------------------------------------------------------------------
COLS="todo:To do working:Working review:Review"
LANES="bruce:Bruce melissa:Melissa agents:Agents"
kcard() { # id title meta lane col
  local opts="" c l
  for l in $LANES; do for c in $COLS; do
    local sel=""; [ "${c%%:*}|${l%%:*}" = "$5|$4" ] && sel=" selected"
    opts+="<option value=\"${c%%:*}|${l%%:*}\"$sel>${c#*:}, ${l#*:}</option>"
  done; done
  cat <<C
<li class="kanban-card" data-id="$1" tabindex="0" aria-describedby="kb-help"><strong>$2</strong><footer><span>$3</span><span class="avatar" data-size="sm" aria-hidden="true">$( [ "$4" = bruce ] && echo BC || { [ "$4" = melissa ] && echo MC || echo AG; } )</span></footer>
<form class="kanban-move" method="post" action="/example/kanban/move"><input type="hidden" name="card" value="$1"><label class="sr-only" for="mv-$1">Move $2 to</label><select id="mv-$1" name="to">$opts</select><button data-size="sm">Move</button></form></li>
C
}
cell() { echo "<ul class=\"kanban-cell\" data-column=\"$2\" aria-label=\"$1, $3\">"; }
$P examples/kanban/swimlanes.html "Kanban" "Swimlanes" "Columns (states) across, lanes (people) down; lanes collapse; columns show WIP against a limit. Drag a card, or Space to pick up, arrows to move, Space to drop; or its own Move form (<ccp-kanban>)." <<EOF
<ccp-kanban>
<p id="kb-help" class="sr-only">Press Space to pick up the card, arrow keys to move it, Space to drop it, Escape to cancel.</p>
<div class="kanban-scroll" tabindex="0" role="region" aria-label="Board, by person">
<div class="kanban" data-columns="3">
  <div class="kanban-head" aria-hidden="true"><div>To do <span class="kanban-wip" data-column="todo"></span></div><div>Working <span class="kanban-wip" data-column="working" data-limit="3"></span></div><div>Review <span class="kanban-wip" data-column="review" data-limit="2"></span></div></div>
  <details class="kanban-lane" data-lane="bruce" open><summary>Bruce <span class="count"></span></summary><div class="kanban-cells">
    $(cell Bruce todo "To do")$(kcard k1 "Replace the TenaFe drives" "hardware" bruce todo)</ul>
    $(cell Bruce working Working)$(kcard k2 "Rotate the mail relay's DKIM key" "mail" bruce working)$(kcard k3 "Upgrade Immich to 2.4" "immich" bruce working)</ul>
    $(cell Bruce review Review)$(kcard k4 "Add a DNS record for wp" "unifi" bruce review)</ul>
  </div></details>
  <details class="kanban-lane" data-lane="melissa" open><summary>Melissa <span class="count"></span></summary><div class="kanban-cells">
    $(cell Melissa todo "To do")$(kcard k5 "New gallery page" "website" melissa todo)</ul>
    $(cell Melissa working Working)$(kcard k6 "Resize the hero images" "website" melissa working)</ul>
    $(cell Melissa review Review)</ul>
  </div></details>
  <details class="kanban-lane" data-lane="agents"><summary>Agents <span class="count"></span></summary><div class="kanban-cells">
    $(cell Agents todo "To do")</ul>
    $(cell Agents working Working)$(kcard k7 "Why did the nightly backup report not arrive?" "pbs" agents working)</ul>
    $(cell Agents review Review)$(kcard k8 "Renew the certificate for aae" "runner" agents review)</ul>
  </div></details>
</div>
</div>
</ccp-kanban>
EOF

# ---- sidebar and layouts (whole pages) ---------------------------------------------------------------
navlinks() { cat <<N
    <header><a href="#">$I_LOGO<span>Agents</span></a></header>
    <section><ul>
      <li><a href="#" aria-current="page">$I_INBOX<span>Waiting on me</span><span class="badge" data-count>3</span></a></li>
      <li><a href="#">$I_LIST<span>All tasks</span></a></li>
      <li><details open><summary>$I_BOARD<span>Boards</span></summary><ul>
        <li><a href="#"><span>homelab</span><span class="count">6</span></a></li>
        <li><a href="#"><span>melissacameron.net</span><span class="count">1</span></a></li>
      </ul></details></li>
      <li><a href="#">$I_SHIELD<span>Approvals</span></a></li>
      <li><a href="#">$I_SETTINGS<span>Settings</span></a></li>
    </ul></section>
    <footer><ul><li><a href="#">$I_USER<span>Bruce Cooper</span></a></li></ul></footer>
N
}
$P examples/sidebar/sidebar.html "Sidebar" "Collapsible sidebar" "The shell's sidebar with nested groups (<details>), collapsible to icons on a wide screen (data-sidebar-toggle, remembered), and a drawer on a phone." "" <<EOF
<ccp-shell class="app">
  <a class="skip-link" href="#main">Skip to content</a>
  <nav popover id="app-nav" class="app-nav" aria-label="Main">
$(navlinks)
  </nav>
  <header class="app-header">
    <button type="button" class="app-menu" data-variant="ghost" data-size="icon" commandfor="app-nav" command="toggle-popover" aria-label="Open navigation">$I_MENU</button>
    <button type="button" class="sidebar-toggle" data-variant="ghost" data-size="icon" data-sidebar-toggle aria-pressed="false" aria-label="Collapse the sidebar to icons">$I_PANEL</button>
    <h1>Waiting on me</h1>
  </header>
  <main class="app-main" id="main"><div class="center stack"><p class="muted">Collapse the sidebar with the panel button; on a phone, open it with the menu button.</p></div></main>
</ccp-shell>
EOF
$P examples/shell/inspector.html "Shell" "Sidebar and inspector" "The shell with a detail pane (an <aside class=\"app-aside\">): a third column from 80rem, below the content when narrower." "" <<EOF
<ccp-shell class="app">
  <a class="skip-link" href="#main">Skip to content</a>
  <nav popover id="app-nav" class="app-nav" aria-label="Main">
$(navlinks)
  </nav>
  <header class="app-header">
    <button type="button" class="app-menu" data-variant="ghost" data-size="icon" commandfor="app-nav" command="toggle-popover" aria-label="Open navigation">$I_MENU</button>
    <h1>Rotate the mail relay's DKIM key</h1>
  </header>
  <main class="app-main" id="main"><div class="center stack"><p>The content: a conversation, a document, a table.</p></div></main>
  <aside class="app-aside" aria-label="Details"><div class="cq"><dl class="description-list"><dt>State</dt><dd><span class="badge" data-state="working">Working</span></dd><dt>Host</dt><dd>mail</dd><dt>Started</dt><dd>$(t 2026-12-14T01:57:00Z "09:57")</dd></dl></div></aside>
</ccp-shell>
EOF
$P examples/shell/auth.html "Shell" "Centred page" "A page with no shell (sign-in, errors): .app-plain centres one card. With one way to sign in, the button just says Sign in." "" <<EOF
<main class="app-plain">
  <div class="stack center" data-width="narrow" data-gap="lg">
    <article class="card">
      <header><div class="cluster">$I_LOGO<h1 class="text-lg">Agents</h1></div><p>Raise a task, talk to it, answer what it asks.</p></header>
      <section class="stack" data-gap="sm"><a class="btn" data-variant="primary" data-size="lg" href="/login">$I_KEY Sign in</a></section>
    </article>
  </div>
</main>
EOF
scripts/imports.sh
echo "components written"
