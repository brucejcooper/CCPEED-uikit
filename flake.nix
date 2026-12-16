{
  description = "CCPEED-uikit: The Cooper Cameron Partnership for Enacting Exciting Design, a native-first design system";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.${system};
      lib = pkgs.lib;

      version = "0.7.3";

      # axe-core, for the accessibility scans (MPL-2.0; test-time only, never shipped).
      axe-core = pkgs.runCommand "axe-core-4.14.1" {
        src = pkgs.fetchurl {
          url = "https://registry.npmjs.org/axe-core/-/axe-core-4.14.1.tgz";
          hash = "sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==";
        };
      } ''
        mkdir -p $out
        tar -xzf $src package/axe.min.js package/LICENSE
        cp package/axe.min.js package/LICENSE $out/
      '';

      # One set of fonts for every screenshot, here and in the sandbox, so the
      # baselines match: Inter for sans-serif and system-ui, DejaVu for the rest.
      fontsConf = pkgs.writeText "ccpeed-fonts.conf" ''
        <?xml version="1.0"?>
        <!DOCTYPE fontconfig SYSTEM "fonts.dtd">
        <fontconfig>
          <dir>${pkgs.inter}/share/fonts</dir>
          <dir>${pkgs.dejavu_fonts}/share/fonts</dir>
          <cachedir prefix="xdg">ccpeed-fontconfig</cachedir>
          <alias binding="same"><family>sans-serif</family><prefer><family>Inter</family></prefer></alias>
          <alias binding="same"><family>system-ui</family><prefer><family>Inter</family></prefer></alias>
          <alias binding="same"><family>monospace</family><prefer><family>DejaVu Sans Mono</family></prefer></alias>
        </fontconfig>
      '';

      browserEnv = {
        PLAYWRIGHT_BROWSERS_PATH = "${pkgs.playwright-driver.browsers}";
        PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
        FONTCONFIG_FILE = "${fontsConf}";
        AXE_CORE_JS = "${axe-core}/axe.min.js";
        # WebKit needs an EGL display. Off NixOS (nimbus is Debian) and in the
        # sandbox there is no /run/opengl-driver: use nixpkgs' Mesa (software).
        __EGL_VENDOR_LIBRARY_FILENAMES = "${pkgs.mesa}/share/glvnd/egl_vendor.d/50_mesa.json";
        LIBGL_DRIVERS_PATH = "${pkgs.mesa}/lib/dri";
        GBM_BACKENDS_PATH = "${pkgs.mesa}/lib/gbm";
        LIBGL_ALWAYS_SOFTWARE = "1";
        WEBKIT_DISABLE_DMABUF_RENDERER = "1";
      };

      src = lib.fileset.toSource {
        root = ./.;
        fileset = lib.fileset.unions [
          ./go.mod ./uikit.go ./uikit_test.go ./icons_test.go ./cmd ./css ./js ./icons ./tokens ./dist ./examples ./tests
          ./custom-elements.json ./package.json ./flake.nix ./scripts ./README.md ./AGENTS.md ./llms.txt ./CHANGELOG.md
        ];
      };

      # The Go tools: the token generator, the docs generator, the import map, the test server.
      tools = pkgs.buildGoModule {
        pname = "ccpeed-tools";
        inherit version src;
        vendorHash = null;
        subPackages = [ "cmd/ccpeed-tokens" "cmd/ccpeed-docs" "cmd/ccpeed-serve" "cmd/ccpeed-importmap" ];
      };

      # dist/, built from source in the sandbox.
      dist = pkgs.stdenvNoCC.mkDerivation {
        pname = "ccpeed-uikit";
        inherit version src;
        nativeBuildInputs = [ pkgs.lightningcss tools ];
        buildPhase = ''
          runHook preBuild
          export CCPEED_NO_DOCS=1
          bash scripts/build.sh
          runHook postBuild
        '';
        installPhase = "cp -r dist $out";
      };

      # The docs site (index, a page per component, the mockups).
      site = pkgs.stdenvNoCC.mkDerivation {
        pname = "ccpeed-uikit-site";
        inherit version src;
        # Shown on every page: the release, and the commit it was built from.
        CCPEED_VERSION = "${version}+${self.shortRev or self.dirtyShortRev or "dirty"}";
        nativeBuildInputs = [ pkgs.lightningcss tools ];
        buildPhase = "bash scripts/build.sh";
        installPhase = "cp -r site $out";
      };

      # A Playwright run over some projects, in the sandbox.
      playwright = name: projects: pkgs.runCommand "ccpeed-${name}" ({
        nativeBuildInputs = [ pkgs.playwright-test tools ];
        CI = "1";
        CCPEED_WORKERS = "2";
      } // browserEnv) ''
        cp -r ${src} repo && chmod -R u+w repo && cd repo
        export HOME=$TMPDIR XDG_CACHE_HOME=$TMPDIR/cache
        playwright test --config tests/playwright.config.js ${lib.concatMapStringsSep " " (p: "--project=${p}") projects}
        touch $out
      '';
    in {
      packages.${system} = {
        default = dist;
        inherit dist site tools axe-core;
      };

      checks.${system} = {
        go-test = tools.overrideAttrs (_: { doCheck = true; checkPhase = "go test ./..."; });
        # The committed dist/ is what a fresh build makes.
        dist-is-current = pkgs.runCommand "ccpeed-dist-is-current" { } ''
          diff -r ${src}/dist ${dist} && touch $out
        '';
        # Blocking: Chromium and Firefox, desktop and iPhone.
        ui = playwright "ui" [ "chromium-desktop" "chromium-iphone" "firefox-desktop" "firefox-iphone" ];
      };

      # Advisory: WebKit (Playwright's WebKit is neither Safari nor iOS Safari).
      # nix build .#checks-webkit
      legacyPackages.${system}.checks-webkit = playwright "ui-webkit" [ "webkit-desktop" "webkit-iphone" ];

      devShells.${system}.default = pkgs.mkShell ({
        packages = [ pkgs.go pkgs.lightningcss pkgs.playwright-test pkgs.nodejs ];
      } // browserEnv);
    };
}
