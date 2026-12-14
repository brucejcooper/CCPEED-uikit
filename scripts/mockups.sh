#!/usr/bin/env bash
# Write the static mockups of the agents' page (examples/aae/*.html) from
# shared fragments, using only the kit. Run once after changing a fragment;
# the HTML files are what is reviewed and tested.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/icons.sh
P=scripts/example-page.sh
t() { echo "<ccp-time><time datetime=\"$1\">$2</time></ccp-time>"; }

# The nav: one element, sidebar or drawer. $1 marks the current item.
nav() {
  cur() { [ "$1" = "$2" ] && echo ' aria-current="page"' || true; }
  cat <<EOF
  <a class="skip-link btn" href="#main">Skip to content</a>
  <nav popover id="app-nav" class="app-nav" aria-label="Main">
    <header>$I_LOGO <span>Agents</span></header>
    <section>
      <ul>
        <li><a href="waiting.html"$(cur "$1" waiting) data-shortcut="w">$I_INBOX <span>Waiting on me</span> <span class="badge" data-state="needs-input">3</span></a></li>
      </ul>
    </section>
    <section>
      <h3>Boards</h3>
      <ul>
        <li><a href="tasks.html"$(cur "$1" tasks) data-shortcut="t">$I_LIST <span>homelab</span> <span class="count">6</span></a></li>
        <li><a href="board.html"$(cur "$1" board)>$I_BOARD <span>homelab as a board</span></a></li>
        <li><a href="tasks.html">$I_LIST <span>melissacameron.net</span> <span class="count">1</span></a></li>
      </ul>
    </section>
    <section>
      <h3>Recent</h3>
      <ul>
        <li><a href="task.html"$(cur "$1" task)><span class="badge" data-state="needs-input"><span class="sr-only">Needs input</span></span> <span>Why did the nightly backup report not arrive?</span></a></li>
        <li><a href="finished.html"$(cur "$1" finished)><span class="badge" data-state="needs-input"><span class="sr-only">Needs input</span></span> <span>Add a DNS record for wp.8bitcloud.com</span></a></li>
        <li><a href="tasks.html"><span class="badge" data-state="working"><span class="sr-only">Working</span></span> <span>Rotate the mail relay's DKIM key</span></a></li>
      </ul>
    </section>
    <footer>
      <ul>
        <li><button type="button" commandfor="shortcuts" command="show-modal" class="only-keyboard">$I_KBD <span>Keyboard shortcuts</span> <kbd>?</kbd></button></li>
        <li><a href="signin.html">$I_LOGOUT <span>Bruce · Sign out</span></a></li>
      </ul>
    </footer>
  </nav>
EOF
}

shortcuts() {
  cat <<EOF
<dialog data-ccp-dialog id="shortcuts" aria-labelledby="shortcuts-title" closedby="any">
  <div>
    <header><h2 id="shortcuts-title">Keyboard shortcuts</h2><p>With a keyboard, anywhere but in a text field.</p></header>
    <dl><dt><kbd>w</kbd></dt><dd>Waiting on me</dd><dt><kbd>t</kbd></dt><dd>The board's tasks</dd><dt><kbd>n</kbd></dt><dd>A new task</dd><dt><kbd>/</kbd></dt><dd>Write to the task</dd><dt><kbd>?</kbd></dt><dd>This help</dd></dl>
    <footer><button type="button" commandfor="shortcuts" command="close">Close</button></footer>
  </div>
</dialog>
EOF
}

header() { # $1 title, $2 extra actions
  cat <<EOF
  <header class="app-header">
    <button type="button" class="app-menu" data-variant="ghost" data-size="icon" commandfor="app-nav" command="toggle-popover" aria-label="Open navigation">$I_MENU</button>
    <h1>$1</h1>
    <div class="app-actions">$2</div>
  </header>
EOF
}

taskrows() { # the homelab board's tasks, Needs input first
  cat <<EOF
<ul class="list" role="list" aria-label="Tasks on homelab">
  <li data-attention><a href="task.html">
    <span class="badge" data-state="needs-input">Needs input</span>
    <span class="list-title">Why did the nightly backup report not arrive?</span>
    $(t 2026-12-14T01:44:00Z "09:44")
    <span class="list-meta">Waiting for your answer: which of the two reports did you mean?</span>
  </a></li>
  <li data-attention><a href="finished.html">
    <span class="badge" data-state="needs-input">Needs input</span>
    <span class="list-title">Add a DNS record for wp.8bitcloud.com</span>
    $(t 2026-12-14T01:20:00Z "09:20")
    <span class="list-meta">The agent says it is finished. Close it, or reply.</span>
  </a></li>
  <li><a href="tasks.html">
    <span class="badge" data-state="working">Working</span>
    <span class="list-title">Rotate the mail relay's DKIM key</span>
    $(t 2026-12-14T01:57:00Z "09:57")
    <span class="list-meta">Generated the new key; publishing the DNS record next.</span>
  </a></li>
  <li><a href="tasks.html">
    <span class="badge" data-state="working">Working</span>
    <span class="list-title">Upgrade Immich to 2.4</span>
    $(t 2026-12-14T01:12:00Z "09:12")
    <span class="list-meta">Status stale: not updated in 48 min. Reading the release notes for breaking changes.</span>
  </a></li>
  <li data-muted><a href="tasks.html">
    <span class="badge" data-state="done-accepted">Done · accepted</span>
    <span class="list-title">Renew the certificate for aae.8bitcloud.com</span>
    $(t 2026-12-13T08:30:00Z "13 Dec, 16:30")
  </a></li>
  <li data-muted><a href="tasks.html">
    <span class="badge" data-state="done-abandoned">Done · abandoned</span>
    <span class="list-title">Try Ionic for the page</span>
    $(t 2026-12-12T03:00:00Z "12 Dec, 11:00")
    <span class="list-meta">Abandoned by Bruce: it needs CSP nonces.</span>
  </a></li>
</ul>
EOF
}

raise() { # $1: "disabled" when the scheduler is down
  local dis=""; [ "${1:-}" = disabled ] && dis=" disabled"
  cat <<EOF
<form class="card" data-size="sm" method="post" action="/tasks" aria-label="Raise a task">
  <div class="stack" data-gap="sm">
    <label for="ask" class="sr-only">The ask</label>
    <textarea id="ask" name="text" rows="2" placeholder="What do you want done?" data-shortcut="n"$dis></textarea>
    <div class="cluster" data-justify="between">
      <span class="muted text-xs">On the board <strong>homelab</strong>. An agent starts within seconds.</span>
      <button data-variant="primary"$dis>Raise</button>
    </div>
  </div>
</form>
EOF
}

# ---- the task list --------------------------------------------------------
$P examples/aae/tasks.html "Mockup" "Task list" "A board's tasks: states at a glance, Needs input first, then Working, then Done; raise a task at the top." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
$(nav tasks)
$(header "homelab" "<a class=\"btn\" data-variant=\"ghost\" data-size=\"sm\" href=\"board.html\" aria-label=\"As a board\">$I_BOARD <span class=\"only-wide\" aria-hidden=\"true\">As a board</span></a>")
  <main class="app-main" id="main">
    <div class="center stack" data-gap="lg">
      $(raise)
      <div class="cluster" data-justify="between">
        <form action="tasks.html" method="get"><fieldset class="segmented"><legend class="sr-only">Show</legend>
          <label><input type="radio" name="show" value="open" checked> Open <span class="count">4</span></label>
          <label><input type="radio" name="show" value="all"> All <span class="count">6</span></label>
        </fieldset></form>
        <div class="input-group"><label for="q" class="sr-only">Search tasks</label><input id="q" type="search" placeholder="Search tasks" name="q"><button type="button" data-size="icon" aria-label="Search">$I_SEARCH</button></div>
      </div>
      $(taskrows)
    </div>
  </main>
</ccp-shell>
</ccp-shortcuts>
$(shortcuts)
EOF

# ---- the scheduler is down -------------------------------------------------
$P examples/aae/scheduler-down.html "Mockup" "Scheduler down" "The page can't reach the scheduler: it shows the last known state at once and says so, and why, in a banner; raising waits." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
  <div class="banner" data-variant="destructive" role="status">$I_ALERT<strong>Can't reach the scheduler.</strong><span>Showing what was known $(t 2026-12-14T01:41:00Z "at 09:41"). It said: connection refused. Retrying every 10 s.</span><div class="actions"><button type="button" data-size="sm">Retry now</button></div></div>
$(nav tasks)
$(header "homelab" "")
  <main class="app-main" id="main">
    <div class="center stack" data-gap="lg">
      $(raise disabled)
      $(taskrows)
    </div>
  </main>
</ccp-shell>
</ccp-shortcuts>
$(shortcuts)
EOF

# ---- the conversation --------------------------------------------------------
facts() {
  cat <<EOF
<section class="stack">
  <article class="card" data-size="sm">
    <header><h3>Status</h3><p>$(t 2026-12-14T01:44:00Z "09:44")</p></header>
    <div class="stack" data-gap="sm">
      <p>Asked which report was meant; waiting for the answer.</p>
      <dl><dt>Doing</dt><dd>Reading PBS's mail log</dd><dt>Waiting on</dt><dd>Bruce</dd></dl>
    </div>
  </article>
  <details class="card" data-size="sm">
    <summary class="text-sm"><strong>The ask</strong>, and as the agent restated it</summary>
    <div class="stack" data-gap="sm">
      <p class="muted">Why did the nightly backup report not arrive this morning?</p>
      <p><strong>Restated:</strong> find why last night's backup report e-mail didn't reach Bruce, and what would fix it.</p>
      <p><strong>Done looks like:</strong> a cause, and a fix proposed or made.</p>
    </div>
  </details>
  <article class="card" data-size="sm">
    <header><h3>Measures</h3></header>
    <dl><dt>Working</dt><dd>14 min</dd><dt>Needs input</dt><dd>16 min</dd><dt>Runs</dt><dd>1</dd><dt>Turns</dt><dd>9</dd><dt>Questions</dt><dd>1</dd><dt>Tokens</dt><dd>in 18,233 · out 4,120</dd><dt>Cost</dt><dd>\$0.41</dd></dl>
  </article>
</section>
EOF
}

taskmenu() {
  cat <<EOF
<button type="button" data-variant="ghost" data-size="icon" popovertarget="task-menu" aria-label="Task actions" data-tooltip="tip-actions">$I_DOTS</button>
<ccp-tooltip popover="manual" id="tip-actions" class="tooltip" role="tooltip">Task actions</ccp-tooltip>
<ccp-menu popover id="task-menu" class="menu" data-align="end">
  <div class="menu-label">t-01JF3K2Q8ZB7</div>
  <ccp-copy value="t-01JF3K2Q8ZB7"><button type="button">$I_COPY Copy the id</button></ccp-copy>
  <a href="#">Crossings and grants</a>
  <hr>
  <button type="button" data-variant="destructive" commandfor="abandon" command="show-modal">Abandon…</button>
</ccp-menu>
<dialog data-ccp-dialog id="abandon" aria-labelledby="abandon-title" closedby="any">
  <form method="post" action="/t/t-01JF3K2Q8ZB7/abandon">
    <header><h2 id="abandon-title">Abandon this task?</h2><p>It ends as Done · abandoned, its VM is destroyed, and the agent is told why.</p></header>
    <div class="field"><label for="why">Why</label><textarea id="why" name="why" rows="2" required></textarea></div>
    <footer><button type="button" commandfor="abandon" command="close">Keep it</button><button data-variant="destructive">Abandon</button></footer>
  </form>
</dialog>
EOF
}

$P examples/aae/task.html "Mockup" "A task's conversation" "A task: the agent's text streaming in, a tool call collapsed, a question waiting for an answer in place, and the composer. Facts and measures beside it on a wide screen, in a sheet on a phone." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
$(nav task)
$(header "Why did the nightly backup report not arrive?" "<span class=\"badge\" data-state=\"needs-input\">Needs input</span><button type=\"button\" class=\"only-narrow\" data-variant=\"ghost\" data-size=\"icon\" commandfor=\"facts\" command=\"show-modal\" aria-label=\"Facts and measures\">$I_INFO</button>$(taskmenu)")
  <main class="app-main" id="main">
    <ccp-stream last-event-id="41" role="log" aria-label="Conversation">
    <ol class="thread">
      <li class="msg" data-by="person" id="e30">
        <div class="msg-meta"><span class="msg-author">Bruce</span> $(t 2026-12-14T01:30:00Z "09:30")</div>
        <div class="msg-body">Why did the nightly backup report not arrive this morning?</div>
      </li>
      <li class="msg" data-by="system" id="e31"><span>Working · run started</span></li>
      <li class="msg" data-by="agent" id="e32">
        <div class="msg-meta"><span class="msg-author">Agent</span> $(t 2026-12-14T01:31:00Z "09:31")</div>
        <div class="msg-body"><p>I'll restate the ask: find why last night's backup report e-mail didn't reach you, and what would fix it. I'll start with PBS's own logs.</p></div>
      </li>
      <li class="msg" data-by="tool" id="e33">
        <details>
          <summary><span class="tool-name">ssh</span> <span class="tool-arg">pbs: journalctl -u proxmox-backup --since yesterday</span> <span class="tool-status">ok · 1.2 s</span></summary>
          <pre>Dec 14 02:00:01 pbs proxmox-backup[812]: starting job 'nightly'
Dec 14 02:41:17 pbs proxmox-backup[812]: job 'nightly' finished: OK
Dec 14 02:41:18 pbs postfix/smtp[1290]: connect to email-smtp.ap-southeast-2.amazonaws.com[3.24.1.9]:587: Connection timed out</pre>
        </details>
      </li>
      <li class="msg" data-by="agent" id="e36">
        <div class="msg-meta"><span class="msg-author">Agent</span> $(t 2026-12-14T01:43:00Z "09:43")</div>
        <div class="msg-body"><p>The backup finished at 02:41. The job's own e-mail didn't leave PBS: postfix timed out connecting to SES on port 587. Before I chase that: there are two reports, and I want to be sure which one you mean.</p></div>
      </li>
      <li class="msg" id="e37">
        <article class="question" aria-labelledby="q1-title">
          <header><p class="question-meta"><span class="badge" data-state="needs-input">Needs input</span> Question from the agent $(t 2026-12-14T01:44:00Z "09:44")</p><h3 id="q1-title">PBS's job e-mail (every night), or the weekly summary the runner sends on Mondays?</h3></header>
          <form method="post" action="/t/t-01JF3K2Q8ZB7/answer" class="question-choices">
            <input type="hidden" name="question" value="q-01">
            <button name="answer" value="PBS's job e-mail">PBS's job e-mail</button>
            <button name="answer" value="The weekly summary">The weekly summary</button>
          </form>
        </article>
      </li>
      <li class="msg" data-by="agent" id="e41" aria-busy="true">
        <div class="msg-meta"><span class="msg-author">Agent</span> <span>writing…</span></div>
        <div class="msg-body"><p class="plain">While you decide, I'm checking whether anything else on PBS reached SES last night. The relay's last successful delivery was</p></div>
      </li>
    </ol>
    </ccp-stream>
    <ccp-composer>
    <form class="composer" method="post" action="/t/t-01JF3K2Q8ZB7/say">
      <div class="composer-box">
        <p class="composer-note">What you send now answers the agent's question.</p>
        <label for="say" class="sr-only">Your answer</label>
        <textarea id="say" name="text" rows="1" enterkeyhint="send" placeholder="Your answer" data-shortcut="/"></textarea>
        <div class="composer-bar">
          <span class="composer-hint" data-keyboard>Enter to send · Shift+Enter for a new line</span>
          <button data-variant="primary" data-size="icon" aria-label="Send">$I_SEND</button>
        </div>
      </div>
    </form>
    </ccp-composer>
  </main>
  <aside class="app-aside only-wide" aria-label="Facts and measures">
$(facts)
  </aside>
</ccp-shell>
</ccp-shortcuts>
<dialog data-ccp-dialog id="facts" class="sheet" data-side="bottom" aria-labelledby="facts-title" closedby="any">
  <div>
    <header><h2 id="facts-title">Facts and measures</h2></header>
$(facts)
    <footer><button type="button" commandfor="facts" command="close">Close</button></footer>
  </div>
</dialog>
$(shortcuts)
EOF

# ---- a finished task, to Close -----------------------------------------------
$P examples/aae/finished.html "Mockup" "A finished task" "The agent says it is finished: the task waits in Needs input with that reason, and offers Close (accept as done) beside the reply box. Replying sends it back to work." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
$(nav finished)
$(header "Add a DNS record for wp.8bitcloud.com" "<span class=\"badge\" data-state=\"needs-input\">Needs input</span>$(taskmenu)")
  <main class="app-main" id="main">
    <div role="log" aria-label="Conversation">
<ol class="thread">
      <li class="msg" data-by="person" id="f1">
        <div class="msg-meta"><span class="msg-author">Bruce</span> $(t 2026-12-14T00:58:00Z "08:58")</div>
        <div class="msg-body">wp.8bitcloud.com should resolve on the LAN and over WireGuard, to the wordpress LXC.</div>
      </li>
      <li class="msg" data-by="tool" id="f2"><details><summary><span class="tool-name">pull_request</span> <span class="tool-arg">bruce/homelab #1812: unifi: a local record for wp</span> <span class="tool-status">merged</span></summary><p>Merged by Bruce at 09:16; the runner applied unifi.yml.</p></details></li>
      <li class="msg" data-by="tool" id="f3"><details><summary><span class="tool-name">ssh</span> <span class="tool-arg">agents: dig +short wp.8bitcloud.com</span> <span class="tool-status">ok</span></summary><pre>192.168.10.225</pre></details></li>
      <li class="msg" data-by="agent" id="f4">
        <div class="msg-meta"><span class="msg-author">Agent</span> $(t 2026-12-14T01:20:00Z "09:20")</div>
        <div class="msg-body"><p>Done. <code>wp.8bitcloud.com</code> now resolves to 192.168.10.225 on the LAN, and over WireGuard (checked from the agents' host through the tunnel's resolver). The change is <a href="#">#1812</a>, merged and applied.</p></div>
      </li>
      <li class="msg" data-by="system" id="f5"><span>Needs input · the agent says it is finished</span></li>
    </ol>
</div>
    <ccp-composer>
    <form class="composer" method="post" action="/t/t-01JF4A/say">
      <div class="composer-box">
        <label for="say" class="sr-only">Reply</label>
        <textarea id="say" name="text" rows="1" enterkeyhint="send" placeholder="Reply to send it back to work" data-shortcut="/"></textarea>
        <div class="composer-bar">
          <span class="composer-hint" data-keyboard>Enter to send</span>
          <button data-variant="ghost" data-size="icon" aria-label="Send the reply">$I_SEND</button>
        </div>
      </div>
      <div class="cluster mt-1 composer-close" data-justify="end">
        <span class="muted text-xs">Accepting ends the task as Done and destroys its VM.</span>
        <button formaction="/t/t-01JF4A/close" data-variant="primary">$I_CHECK Close: accept as done</button>
      </div>
    </form>
    </ccp-composer>
  </main>
</ccp-shell>
</ccp-shortcuts>
$(shortcuts)
EOF

# ---- waiting on me: approvals ------------------------------------------------
$P examples/aae/approval.html "Mockup" "An approval request" "Waiting on me: an agent asks to cross the boundary. What, where, for how long, the boundary's reason, and the agent's own words, marked; Allow once, Allow for this task, Refuse, as plain form buttons." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
$(nav waiting)
$(header "Waiting on me" "")
  <main class="app-main" id="main">
    <div class="center stack" data-gap="lg">
      <p class="muted">Three things wait for you: two requests to cross, and one question.</p>
      <article class="approval" data-risk="high" aria-labelledby="a1-title">
        <header>
          <div class="cluster"><span class="badge" data-state="needs-input">Waiting on you</span><span class="badge" data-variant="destructive">High risk</span></div>
          <h2 id="a1-title">Restart postfix on mail, as root</h2>
          <p>Asked by <a href="task.html">Why did the nightly backup report not arrive?</a> · $(t 2026-12-14T01:55:00Z "09:55")</p>
        </header>
        <dl class="approval-facts">
          <dt>What</dt><dd><code>systemctl restart postfix</code></dd>
          <dt>Where</dt><dd>mail (LXC 212), as root</dd>
          <dt>For</dt><dd>20 minutes, then its certificate expires</dd>
          <dt>Why asked</dt><dd>Restarts the mail relay; mail stops for some seconds.</dd>
        </dl>
        <blockquote class="agent-words"><p>Postfix on mail still has the old SES endpoint cached after the DNS change. A restart picks up the new one; then I'll resend last night's report.</p><footer>The agent's own words</footer></blockquote>
        <form method="post" action="/crossings/c-01JF3M/decide" class="approval-actions">
          <input type="hidden" name="request" value="c-01JF3M">
          <button name="decision" value="once" data-variant="primary">Allow once</button>
          <button name="decision" value="task">Allow for this task</button>
          <button name="decision" value="refuse" data-variant="destructive">Refuse</button>
          <details class="refuse-reason"><summary class="muted text-xs">Refuse with a reason</summary>
            <div class="field mt-1"><label for="a1-reason" class="sr-only">Reason</label><textarea id="a1-reason" name="reason" rows="2" placeholder="Told to the agent, in words it can act on"></textarea></div>
          </details>
        </form>
        <p class="approval-note">$I_KEY Needs your passkey: you'll sign in again to decide.</p>
      </article>
      <article class="approval" aria-labelledby="a2-title">
        <header>
          <div class="cluster"><span class="badge" data-state="needs-input">Waiting on you</span><span class="badge" data-variant="secondary">Medium risk</span></div>
          <h2 id="a2-title">Read the fileserver's logs share</h2>
          <p>Asked by <a href="tasks.html">Upgrade Immich to 2.4</a> · $(t 2026-12-14T01:38:00Z "09:38")</p>
        </header>
        <dl class="approval-facts">
          <dt>What</dt><dd>Read <code>//fileserver/logs/immich/</code></dd>
          <dt>Where</dt><dd>fileserver (LXC 203), read-only</dd>
          <dt>Why asked</dt><dd>No rule allows it; the share holds other hosts' journals too.</dd>
        </dl>
        <blockquote class="agent-words"><p>I want last week's Immich logs to see whether the 2.3 migration warnings ever cleared.</p><footer>The agent's own words</footer></blockquote>
        <form method="post" action="/crossings/c-01JF3J/decide" class="approval-actions">
          <input type="hidden" name="request" value="c-01JF3J">
          <button name="decision" value="once" data-variant="primary">Allow once</button>
          <button name="decision" value="task">Allow for this task</button>
          <button name="decision" value="refuse" data-variant="destructive">Refuse</button>
        </form>
      </article>
      <a class="card" data-size="sm" href="task.html"><header><h2 class="text-sm">A question: Why did the nightly backup report not arrive?</h2><p>PBS's job e-mail (every night), or the weekly summary? · $(t 2026-12-14T01:44:00Z "09:44")</p></header></a>
    </div>
  </main>
</ccp-shell>
</ccp-shortcuts>
$(shortcuts)
EOF

# ---- the board -------------------------------------------------------------------
col() { # $1 state title, $2 badge state, $3 cards
  echo "<section class=\"board-col\" aria-labelledby=\"col-$2\"><h2 id=\"col-$2\"><span class=\"badge\" data-state=\"$2\">$1</span></h2><ul class=\"board-cards\" role=\"list\">$3</ul></section>"
}
card() { # $1 href $2 title $3 meta $4 time
  echo "<li><a class=\"card\" data-size=\"sm\" href=\"$1\"><header><h3>$2</h3><p>$3</p></header><footer class=\"muted text-xs\">$4</footer></a></li>"
}
$P examples/aae/board.html "Mockup" "The board" "A board as columns by state, Needs input first: side by side on a wide screen, one after another on a phone. The board's file could not be read, and the page says plainly why and what fixes it." mockup <<EOF
<ccp-shortcuts>
<ccp-shell class="app">
$(nav board)
$(header "homelab" "<a class=\"btn\" data-variant=\"ghost\" data-size=\"sm\" href=\"tasks.html\" aria-label=\"As a list\">$I_LIST <span class=\"only-wide\" aria-hidden=\"true\">As a list</span></a><button type=\"button\" data-variant=\"primary\" data-size=\"sm\" data-shortcut=\"n\">$I_PLUS New task</button>")
  <main class="app-main" id="main">
    <div class="stack" data-gap="lg">
      <div class="alert" data-variant="warning">$I_ALERT<strong>This board's file can't be read from the forge.</strong><p>bruce/homelab is private and no read token is installed, so the last copy read (2 h ago) is in use. To fix it, install a read token: see the README, "Boards".</p></div>
      <div class="board">
$(col "Needs input" needs-input "$(card task.html "Why did the nightly backup report not arrive?" "Waiting for your answer: which of the two reports?" "$(t 2026-12-14T01:44:00Z 09:44)")$(card finished.html "Add a DNS record for wp.8bitcloud.com" "The agent says it is finished." "$(t 2026-12-14T01:20:00Z 09:20)")")
$(col "Working" working "$(card tasks.html "Rotate the mail relay's DKIM key" "Generated the new key; publishing the DNS record next." "$(t 2026-12-14T01:57:00Z 09:57)")$(card tasks.html "Upgrade Immich to 2.4" "Status stale: not updated in 48 min." "$(t 2026-12-14T01:12:00Z 09:12)")")
$(col "Done" done-accepted "$(card tasks.html "Renew the certificate for aae.8bitcloud.com" "Accepted by Bruce." "$(t 2026-12-13T08:30:00Z "13 Dec")")$(card tasks.html "Try Ionic for the page" "Abandoned: it needs CSP nonces." "$(t 2026-12-12T03:00:00Z "12 Dec")")")
      </div>
    </div>
  </main>
</ccp-shell>
</ccp-shortcuts>
$(shortcuts)
EOF

# ---- sign-in -------------------------------------------------------------------
$P examples/aae/signin.html "Mockup" "Sign-in" "The landing page for someone not signed in: nothing of the page is served, only one way in: a Sign in button." mockup <<EOF
<main class="app-plain">
  <div class="stack center" data-width="narrow" data-gap="lg">
    <article class="card">
      <header><div class="cluster">$I_LOGO<h1 class="text-lg">Agents</h1></div><p>Bruce's agents: raise a task, talk to it, answer what it asks.</p></header>
      <section class="stack" data-gap="sm">
        <a class="btn" data-variant="primary" data-size="lg" href="/login">$I_KEY Sign in</a>
        <p class="muted text-xs">You'll come back here after signing in. Deciding a high-risk request asks for your passkey again.</p>
      </section>
    </article>
    <p class="muted text-xs">Signed out. Nothing on this page is shown to anyone not signed in.</p>
  </div>
</main>
EOF
scripts/imports.sh
echo "mockups written"
