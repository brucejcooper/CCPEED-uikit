# Inline SVG icons for the examples and mockups: simple strokes drawn for
# the kit (24px grid, currentColor). Source this file.
svg() { echo "<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">$1</svg>"; }
I_MENU=$(svg '<path d="M4 6h16M4 12h16M4 18h16"/>')
I_PLUS=$(svg '<path d="M12 5v14M5 12h14"/>')
I_SEND=$(svg '<path d="M12 19V5M5 12l7-7 7 7"/>')
I_COPY=$(svg '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>')
I_CHECK=$(svg '<path d="M5 12l5 5 9-10"/>')
I_X=$(svg '<path d="M6 6l12 12M18 6L6 18"/>')
I_ALERT=$(svg '<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 18h.01"/>')
I_INFO=$(svg '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>')
I_SEARCH=$(svg '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')
I_DOTS=$(svg '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>')
I_INBOX=$(svg '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 2h6l1-2h5"/>')
I_SHIELD=$(svg '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>')
I_KEY=$(svg '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>')
I_BOARD=$(svg '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>')
I_LIST=$(svg '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')
I_CLOCK=$(svg '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')
I_SERVER=$(svg '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>')
I_LOGOUT=$(svg '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>')
I_KBD=$(svg '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>')
I_TOOL=$(svg '<path d="M4 17l6-6-6-6M12 19h8"/>')
I_LOGO='<svg class="logo" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor"/><path d="M8 12.5l2.5 2.5L16 9" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
