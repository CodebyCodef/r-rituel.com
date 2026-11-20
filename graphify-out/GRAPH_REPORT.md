# Graph Report - R-Rituel  (2026-11-20)

## Corpus Check
- 144 files · ~939,828 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 71 file(s) not represented in the graph (top: .csv 53, .css 14, (none) 3)

## Summary
- 2811 nodes · 5559 edges · 139 communities (113 shown, 26 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 319 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `08e242fe`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- lib
- diagram.js
- photos.mjs
- pull-hig.mjs
- validate_data.py
- scripts/core.py
- ShadcnInstaller
- ui.js
- consistency.mjs
- icons.mjs
- start.mjs
- gray
- copy-lint.mjs
- demo.ts
- DesignSystemGenerator
- slide_search_core.py
- gate.mjs
- scenes/lib.js
- json
- [id]/page.tsx
- csv
- moments.mjs
- design_system.py
- shared.js
- test_data_contracts.py
- perf.mjs
- test_design_system_mode.py
- fx.js
- shoot.mjs
- test_style_taxonomy.py
- html-token-validator.py
- booking.test.ts
- design_system.py
- effects.mjs
- slots.ts
- system.js
- package.json
- test_core.py
- moments/lib.js
- layout/check.mjs
- test_data_contracts.py
- unittest
- spacing
- TestTailwindConfigGenerator
- public/assets/motion/motion.js
- sleep
- compilerOptions
- icon/generate.py
- lib/booking.ts
- color
- pick.mjs
- deal.mjs
- runWidth
- argparse
- cip/generate.py
- fontSize
- .generate_config_string
- shader
- CatalogRefreshTest
- lib/booking.ts
- validate-asset.cjs
- radius
- logo/generate.py
- TestWebStackFreshness
- pick.js
- run
- logo/generate.py
- design-tokens-starter.json
- .test_node_check_parses_generated_config
- TestDomainDetection
- TestSearchDomains
- die
- block
- TestDomainDetection
- .generate
- search-slides.py
- card
- booking-flow.tsx
- mount
- inject-brand-context.cjs
- TestNativeDesktopStackFreshness
- glCap
- die
- ._base_config
- sync-brand-to-tokens.cjs
- test_native_desktop_stack_freshness.py
- button
- duration
- ref_node_fs
- refsOf
- BM25
- BM25
- BM25
- sweepWidth
- test_text_layout_resilience.py
- .write_config
- .add_colors
- mount
- .add_plugins
- .recommend_plugins
- _check_font_catalog
- BM25
- radius
- lg
- sm
- LedgerGateway
- layout.tsx
- shaderLint
- opencode.json
- padding-y
- xl
- none
- TestFixtureValidation
- lifecycle
- 16
- 1
- 3
- 8
- destructive
- destructive-foreground
- muted
- primary-foreground
- ring
- secondary-foreground
- next-env.d.ts
- backgrounds.js
- layout-check.js
- _load_csv

## God Nodes (most connected - your core abstractions)
1. `lib()` - 148 edges
2. `TailwindConfigGenerator` - 58 edges
3. `sel()` - 48 edges
4. `shown()` - 45 edges
5. `inFixed()` - 42 edges
6. `DesignSystemGenerator` - 35 edges
7. `TestTailwindConfigGenerator` - 35 edges
8. `ShadcnInstaller` - 34 edges
9. `rgba()` - 34 edges
10. `Diagram` - 32 edges

## Surprising Connections (you probably didn't know these)
- `TestReasoningContract` --uses--> `DesignSystemGenerator`  [INFERRED]
  .opencode/skills/ui-ux-pro-max/scripts/tests/test_data_contracts.py → .opencode/skills/ui-ux-pro-max/scripts/design_system.py
- `TestEndToEndCoherence` --uses--> `DesignSystemGenerator`  [INFERRED]
  .opencode/skills/ui-ux-pro-max/scripts/tests/test_design_system_mode.py → .opencode/skills/ui-ux-pro-max/scripts/design_system.py
- `TestTailwindConfigGenerator` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .opencode/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .opencode/skills/ui-styling/scripts/tailwind_config_gen.py
- `TestGeneratedConfigIsValidJs` --uses--> `TailwindConfigGenerator`  [INFERRED]
  .opencode/skills/ui-styling/scripts/tests/test_tailwind_config_gen.py → .opencode/skills/ui-styling/scripts/tailwind_config_gen.py
- `init()` --indirect_call--> `gl()`  [INFERRED]
  .agents/skills/design-taste-frontend/assets/effects/fx.js → .agents/skills/design-taste-frontend/assets/scenes/lib.js

## Import Cycles
- None detected.

## Communities (139 total, 26 thin omitted)

### Community 0 - "lib"
Cohesion: 0.06
Nodes (135): lib(), add(), arrive(), audit(), backdrop(), barRoot(), beneath(), bordered() (+127 more)

### Community 1 - "diagram.js"
Cohesion: 0.05
Nodes (45): api, auto(), axesOf(), CAPS, clamp(), cleanName(), Diagram, ease() (+37 more)

### Community 2 - "photos.mjs"
Cohesion: 0.06
Nodes (69): ALIAS, argv, byId, cmdPath(), craftFits(), craftOf(), CRAFTS, credit() (+61 more)

### Community 3 - "pull-hig.mjs"
Cohesion: 0.07
Nodes (65): abstractOf(), ALL_PLATFORMS, anchorEntries(), anchorMapFor(), cellText(), collapseBlankLines(), collectReferences(), coveredPlatformsLine() (+57 more)

### Community 4 - "validate_data.py"
Cohesion: 0.06
Nodes (31): BM25, _contains_phrase(), detect_domain(), _domain_keywords(), _exact_match_diagnostic(), _exact_row_identity(), _exact_stack_identifier(), _file_signature() (+23 more)

### Community 5 - "scripts/core.py"
Cohesion: 0.06
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 6 - "ShadcnInstaller"
Cohesion: 0.06
Nodes (61): collage(), film(), init(), letters(), liveWord(), lockLines(), other(), phone() (+53 more)

### Community 7 - "ui.js"
Cohesion: 0.03
Nodes (56): argv, asJson, AUDIENCE, BANNED, BUSY_EDGE, BUSY_RNG, CATEGORY, CHECKS (+48 more)

### Community 8 - "consistency.mjs"
Cohesion: 0.08
Nodes (54): ALIAS, argv, CACHE, checkCmd(), clean(), colours(), contentBox(), fetchCached() (+46 more)

### Community 9 - "icons.mjs"
Cohesion: 0.05
Nodes (46): color, ALIAS, allTypes, args, axisOrder(), axisVal(), block(), buttonInk() (+38 more)

### Community 10 - "start.mjs"
Cohesion: 0.05
Nodes (53): $type, $value, $type, $value, $type, $value, $type, $value (+45 more)

### Community 11 - "gray"
Cohesion: 0.07
Nodes (47): APART, args, attrOf(), BLOCK, brandsOf(), CAST, CAST_CO, clip() (+39 more)

### Community 12 - "copy-lint.mjs"
Cohesion: 0.05
Nodes (37): args, base, children, dot, FAMILY, files, fp, gateDir (+29 more)

### Community 13 - "demo.ts"
Cohesion: 0.16
Nodes (20): BusinessConfig, businessConfig, BookingDeps, config, deps(), now, TestDeps, validInput (+12 more)

### Community 14 - "DesignSystemGenerator"
Cohesion: 0.06
Nodes (35): clamp(), coarse(), damp(), ease, fitLine(), fontsReady(), gl(), glBudget (+27 more)

### Community 15 - "slide_search_core.py"
Cohesion: 0.16
Nodes (9): calculate_pattern_break(), detect_domain(), get_background_config(), get_color_for_emotion(), get_layout_for_goal(), get_typography_for_slide(), _load_decision_csv(), search_with_context() (+1 more)

### Community 16 - "gate.mjs"
Cohesion: 0.13
Nodes (28): officeHours, Weekday, windowsFor(), getAvailability(), slotsForDate(), addDays(), CalendarDate, eachDate() (+20 more)

### Community 17 - "scenes/lib.js"
Cohesion: 0.09
Nodes (35): auditPage(), buildIndex(), cmdCheck(), cmdGallery(), cmdList(), cmdPick(), cmdServe(), cmdSheet() (+27 more)

### Community 18 - "json"
Cohesion: 0.12
Nodes (24): HomePage(), PHOTOS, screen(), variants(), weekdayHours(), AvailabilityBody, Booked, BookingFlow() (+16 more)

### Community 19 - "[id]/page.tsx"
Cohesion: 0.12
Nodes (26): _check_app_interface_contract(), _check_catalog_contract(), _check_catalog_summary(), _check_chart_contract(), _check_color_contract(), _check_core_data_contract(), _check_file(), _check_icon_contract() (+18 more)

### Community 20 - "csv"
Cohesion: 0.08
Nodes (27): accentPalette(), color, fill(), grab(), held(), inkPalette(), isDark(), knockOf() (+19 more)

### Community 21 - "moments.mjs"
Cohesion: 0.08
Nodes (31): analyse(), args, B, child, count(), cpuSnap(), die(), exited (+23 more)

### Community 22 - "design_system.py"
Cohesion: 0.09
Nodes (31): BASE_UNIFORMS, CALM_SPOTS, clamp(), config, cssToHex(), DEFAULT_PALETTE, FOCAL, FOCAL_BY_ID (+23 more)

### Community 23 - "shared.js"
Cohesion: 0.10
Nodes (8): test_sync_parses_bundled_starter_template(), format_brief(), format_results(), main(), main(), _run(), test_flags_hardcoded_hex_sharing_line_with_token(), test_token_only_line_reports_no_violation()

### Community 24 - "test_data_contracts.py"
Cohesion: 0.20
Nodes (8): apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch(), generate_icon(), generate_sizes(), load_env(), main()

### Community 26 - "test_design_system_mode.py"
Cohesion: 0.11
Nodes (8): _contrast_ratio(), _derive_dark_palette(), _palette_is_dark(), _relative_luminance(), _select_palette_for_mode(), TestEndToEndCoherence, TestLuminance, TestPaletteSelection

### Community 27 - "fx.js"
Cohesion: 0.08
Nodes (36): vitest, createGoogleCalendar(), GoogleCalendarDeps, base, asArray(), asObject(), asString(), authHeaders() (+28 more)

### Community 28 - "shoot.mjs"
Cohesion: 0.08
Nodes (21): allIds, args, boxIds, by, child, defaultProfile(), fails, guard (+13 more)

### Community 29 - "test_style_taxonomy.py"
Cohesion: 0.09
Nodes (22): tilesMod, args, call(), child, defaultProfile(), guard, HEIGHTS, jumpTo() (+14 more)

### Community 30 - "html-token-validator.py"
Cohesion: 0.13
Nodes (12): get_context(), is_allowed_exception(), is_allowed_rgba(), is_inside_block(), load_css_variables(), main(), print_result(), print_summary() (+4 more)

### Community 31 - "booking.test.ts"
Cohesion: 0.10
Nodes (26): args, buildIndex(), checkFilters(), commands, ENUMS, FX, gallery(), INDEX (+18 more)

### Community 32 - "design_system.py"
Cohesion: 0.08
Nodes (12): ansi_ljust(), _detect_page_type(), format_ascii_box(), format_master_md(), format_page_override_md(), _generate_intelligent_overrides(), hex_to_ansi(), persist_design_system() (+4 more)

### Community 33 - "effects.mjs"
Cohesion: 0.09
Nodes (24): react-dom@^19.1.1, devDependencies, @types/node@^22.15.0, @types/react@^19.1.0, @types/react-dom@^19.1.0, typescript@^5.9.2, vitest@^3.2.4, name (+16 more)

### Community 34 - "slots.ts"
Cohesion: 0.14
Nodes (26): actionbar(), DAY_NAMES, DAYS, daySet(), faq(), forms(), glowOnHover(), GROUNDS (+18 more)

### Community 35 - "system.js"
Cohesion: 0.13
Nodes (12): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors, _check_typography_contract(), _configured_font_names(), contrast_ratio() (+4 more)

### Community 36 - "package.json"
Cohesion: 0.12
Nodes (15): clamp(), ease, inCard(), phone(), reduced(), scrub(), still(), stillWhy() (+7 more)

### Community 37 - "test_core.py"
Cohesion: 0.08
Nodes (6): format_markdown(), generate_design_system(), TestBm25CoreBehavior, TestDiagnosticsContracts, TestPersistence, TestTokenizer

### Community 38 - "moments/lib.js"
Cohesion: 0.16
Nodes (21): dynamic, GET(), dynamic, POST(), failureResponse(), messageOf(), NotConfiguredError, notConfiguredResponse() (+13 more)

### Community 39 - "layout/check.mjs"
Cohesion: 0.09
Nodes (19): args, child, chrome, defaultProfile(), guard, here, { heroes }, kill() (+11 more)

### Community 40 - "test_data_contracts.py"
Cohesion: 0.10
Nodes (10): apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), read_rows(), split_values(), style_identities(), TestLandingAndStackContract (+2 more)

### Community 41 - "unittest"
Cohesion: 0.11
Nodes (3): TestFixtureValidation, TestMetricMath, TestThresholdGate

### Community 42 - "spacing"
Cohesion: 0.19
Nodes (19): boxOf(), counts(), enter(), enterSteps(), fontsIn(), hostOf(), init(), jump() (+11 more)

### Community 43 - "TestTailwindConfigGenerator"
Cohesion: 0.13
Nodes (11): _e(), generate_chart_slide(), generate_cta_slide(), generate_deck(), generate_metrics_slide(), generate_problem_slide(), generate_solution_slide(), generate_testimonial_slide() (+3 more)

### Community 44 - "public/assets/motion/motion.js"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 45 - "sleep"
Cohesion: 0.19
Nodes (19): boxOf(), counts(), enter(), enterSteps(), fontsIn(), hostOf(), init(), jump() (+11 more)

### Community 46 - "compilerOptions"
Cohesion: 0.13
Nodes (18): nextConfig, dependencies, next@^15.5.4, react@^19.1.1, next, react, cancelAppointment(), CancelForm() (+10 more)

### Community 47 - "icon/generate.py"
Cohesion: 0.22
Nodes (14): cropTo(), deadIoPass(), glFallbackPass(), hiddenNow(), hiddenWalk(), lose(), narrowPass(), reducedPass() (+6 more)

### Community 48 - "lib/booking.ts"
Cohesion: 0.20
Nodes (15): Availability, AvailabilityQuery, BookedAppointment, cancelBooking(), createBooking(), CreateBookingInput, describeEvent(), fail() (+7 more)

### Community 50 - "pick.mjs"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 51 - "deal.mjs"
Cohesion: 0.16
Nodes (9): generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url(), load_backgrounds_config(), load_brand_colors(), main() (+1 more)

### Community 52 - "runWidth"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 53 - "argparse"
Cohesion: 0.15
Nodes (11): DARK, deal(), FLAT_TYPES, HERE, OWN_LOUD, random(), roleOf(), strHash() (+3 more)

### Community 54 - "cip/generate.py"
Cohesion: 0.15
Nodes (16): args, darkIds(), dealOnce(), draw(), fits(), HAS, here, hero (+8 more)

### Community 55 - "fontSize"
Cohesion: 0.15
Nodes (17): auditFindings(), clusterLooks(), extrasFindings(), groupSame(), invertedLook(), isLocal(), lookName(), median() (+9 more)

### Community 56 - ".generate_config_string"
Cohesion: 0.12
Nodes (9): build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main(), format_output() (+1 more)

### Community 57 - "shader"
Cohesion: 0.12
Nodes (16): $type, $value, $type, $value, $type, $value, $type, $value (+8 more)

### Community 59 - "CatalogRefreshTest"
Cohesion: 0.23
Nodes (15): compile(), fallbackCSS(), grainCSS(), HAS_WEBGL(), hashSeed(), prepareHost(), rng(), shader() (+7 more)

### Community 60 - "lib/booking.ts"
Cohesion: 0.21
Nodes (5): detect_domain(), _load_csv(), search(), search_all(), _search_csv()

### Community 61 - "validate-asset.cjs"
Cohesion: 0.12
Nodes (7): BM25, detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv()

### Community 62 - "radius"
Cohesion: 0.20
Nodes (11): calculateCompliance(), colorDistance(), displayPalette(), extractHexColors(), findNearestBrandColor(), fs, generateImageMagickCommand(), hexToRgb() (+3 more)

### Community 63 - "logo/generate.py"
Cohesion: 0.18
Nodes (5): enhance_prompt(), generate_batch(), generate_logo(), load_env(), main()

### Community 65 - "pick.js"
Cohesion: 0.25
Nodes (13): checkManifest(), formatBytes(), formatOutput(), fs, main(), parseFilename(), path, RULES (+5 more)

### Community 66 - "run"
Cohesion: 0.19
Nodes (14): $type, $value, $type, $value, $type, $value, primitive, radius (+6 more)

### Community 69 - ".test_node_check_parses_generated_config"
Cohesion: 0.28
Nodes (12): clashes(), dealable(), filterEffects(), fitsKind(), kindOf(), KINDS, parseSlot(), pick() (+4 more)

### Community 70 - "TestDomainDetection"
Cohesion: 0.18
Nodes (13): addressMod, basicsMod, motionMod, rhythmMod, visualMod, browserChecks(), copyChecks(), errLine() (+5 more)

### Community 72 - "die"
Cohesion: 0.15
Nodes (12): component, $type, $value, dark, semantic, $schema, $type, $value (+4 more)

### Community 75 - ".generate"
Cohesion: 0.18
Nodes (3): _filter_anti_patterns_for_mode(), _resolve_dial(), TestAntiPatternGating

### Community 76 - "search-slides.py"
Cohesion: 0.27
Nodes (5): format_context(), format_result(), main(), search(), search_all()

### Community 77 - "card"
Cohesion: 0.26
Nodes (12): allow(), applyWaivers(), block(), errorReason(), guard, readJson(), readLedger(), record() (+4 more)

### Community 78 - "booking-flow.tsx"
Cohesion: 0.25
Nodes (4): generate_html(), get_deliverable_info(), get_image_base64(), main()

### Community 79 - "mount"
Cohesion: 0.17
Nodes (8): args, fs, minimal, MINIMAL_TOKENS, path, projectRoot, tokensPath, wrapStyle

### Community 80 - "inject-brand-context.cjs"
Cohesion: 0.24
Nodes (11): extensions, formatReport(), fs, getFiles(), main(), parseArgs(), path, patterns (+3 more)

### Community 81 - "TestNativeDesktopStackFreshness"
Cohesion: 0.20
Nodes (12): $type, $value, bg, bg, padding, shadow, card, bg (+4 more)

### Community 82 - "glCap"
Cohesion: 0.21
Nodes (4): _query_wants_dark(), _resolve_color_mode(), _style_is_dark_primary(), TestModeResolution

### Community 83 - "die"
Cohesion: 0.27
Nodes (9): CDP, die(), findChrome(), inProject(), launch(), perf(), serve(), shot() (+1 more)

### Community 84 - "._base_config"
Cohesion: 0.31
Nodes (10): extractColorsFromTable(), extractCoreAttributes(), extractHexColors(), extractImageStyle(), extractTypography(), extractVoice(), fs, generatePromptAddition() (+2 more)

### Community 87 - "button"
Cohesion: 0.29
Nodes (7): enforceBudget(), glBudget(), glCap(), LiveSet, tpAdd(), tpHeld(), tpMax()

### Community 88 - "duration"
Cohesion: 0.38
Nodes (10): copyChecks(), copyTerms(), holds(), holdsAny(), moreFindings(), norm(), placeAt(), stem() (+2 more)

### Community 90 - "ref_node_fs"
Cohesion: 0.29
Nodes (8): adjustBrightness(), { execFileSync }, extractColorsFromMarkdown(), fs, generateColorScale(), main(), path, updateDesignTokens()

### Community 91 - "refsOf"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 92 - "BM25"
Cohesion: 0.20
Nodes (10): fg, font-size, hover-bg, button, $type, $value, $type, $value (+2 more)

### Community 93 - "BM25"
Cohesion: 0.20
Nodes (10): fast, normal, slow, $type, $value, $type, $value, duration (+2 more)

### Community 94 - "BM25"
Cohesion: 0.22
Nodes (6): authUrl, env, exchange(), ADR-0003, SCOPES, server

### Community 95 - "sweepWidth"
Cohesion: 0.22
Nodes (9): attrs(), cssRefs(), jsRefs(), kindOf(), local(), metas(), refsOf(), stripRef() (+1 more)

### Community 96 - "test_text_layout_resilience.py"
Cohesion: 0.18
Nodes (3): read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

### Community 98 - ".add_colors"
Cohesion: 0.29
Nodes (8): bySev(), clean(), groupLike(), lostFindings(), mergeCut(), runSweep(), sweepWidth(), takePage()

### Community 99 - "mount"
Cohesion: 0.24
Nodes (11): compose(), get(), load(), mount(), mountAll(), normalizePalette(), paletteKind(), parseJSON() (+3 more)

### Community 100 - ".add_plugins"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 104 - ".recommend_plugins"
Cohesion: 0.43
Nodes (7): activeIn(), below(), dotOf(), findProject(), lastTouch(), traceFile(), unarmedPage()

### Community 105 - "_check_font_catalog"
Cohesion: 0.27
Nodes (6): TestGeneratedCatalogContract, _catalog_date(), _check_font_catalog(), _check_phosphor_catalog(), _imported_weights(), _valid_google_fonts_exclusion_source()

### Community 108 - "radius"
Cohesion: 0.40
Nodes (6): applyFlags(), fileAt(), findPage(), isUrl(), kindArg(), slash()

### Community 109 - "lg"
Cohesion: 0.40
Nodes (6): codeOnly(), hashOf(), kitIndex(), kitTwin(), norm(), staticChecks()

### Community 110 - "sm"
Cohesion: 0.33
Nodes (6): freshProfile(), inProject(), opt(), profileBase(), roundsArg(), str()

### Community 113 - "shaderLint"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 114 - "opencode.json"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 115 - "padding-y"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 116 - "xl"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 117 - "none"
Cohesion: 0.50
Nodes (4): glslIn(), isGLSL(), lintGLSL(), shaderLint()

### Community 118 - "TestFixtureValidation"
Cohesion: 0.50
Nodes (3): instructions, plugins, $schema

### Community 119 - "lifecycle"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 120 - "16"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 121 - "1"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 122 - "3"
Cohesion: 1.00
Nodes (3): lifecycle(), loop(), sync()

### Community 123 - "8"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 124 - "destructive"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 125 - "destructive-foreground"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 126 - "muted"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 127 - "primary-foreground"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 128 - "ring"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 129 - "secondary-foreground"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 130 - "next-env.d.ts"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 131 - "backgrounds.js"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 132 - "layout-check.js"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

## Knowledge Gaps
- **3 isolated node(s):** `ADR-0003`, `ADR-0003`, `ADR-0003`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1064 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `lib()` connect `lib` to `ui.js`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Are the 51 inferred relationships involving `lib()` (e.g. with `arrive()` and `audit()`) actually correct?**
  _`lib()` has 51 INFERRED edges - model-reasoned connections that need verification._
- **What connects `ADR-0003`, `ADR-0003`, `ADR-0003` to the rest of the system?**
  _3 weakly-connected nodes found - possible missing edges._
- **Should `lib` be split into smaller, more focused modules?**
  _Cohesion score 0.05791505791505792 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `fx.js` to `effects.mjs`, `moments/lib.js`, `demo.ts`, `gate.mjs`, `argparse`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `TailwindConfigGenerator` (e.g. with `TestGeneratedConfigIsValidJs` and `TestTailwindConfigGenerator`) actually correct?**
  _`TailwindConfigGenerator` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `diagram.js` be split into smaller, more focused modules?**
  _Cohesion score 0.052393857271906055 - nodes in this community are weakly interconnected._