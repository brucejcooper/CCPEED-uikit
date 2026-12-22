// Every module at once: for trying the kit out (a scratch page, a demo),
// not for apps. An app's page imports only the modules it uses, one
// <script type="module"> each; each module imports its own dependencies.
// Importing a module defines its custom elements and does nothing else
// (dialog.js installs its listeners only if the page has a
// dialog[data-ccp-dialog]).
import "./calendar.js";
import "./carousel.js";
import "./command.js";
import "./composer.js";
import "./contextmenu.js";
import "./copy.js";
import "./data-table.js";
import "./dialog.js";
import "./dropzone.js";
import "./fan.js";
import "./kanban.js";
import "./menu.js";
import "./pr-status.js";
import "./resizable.js";
import "./shell.js";
import "./shortcuts.js";
import "./sortable-table.js";
import "./stream.js";
import "./tags.js";
import "./time.js";
import "./toast.js";
import "./tooltip.js";
export { toast } from "./toast.js";
export { closeDialog, enhanceDialogs } from "./dialog.js";
