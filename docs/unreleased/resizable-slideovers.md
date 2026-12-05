# Native resizable slideovers (unreleased)

Every native slideover now has an accessible inner-edge resize separator by default, including panels created through the factory or on existing elements. Left/right panels resize width; top/bottom panels resize height. Pointer drag, arrows, Shift+arrows, Home/End and double-click reset are supported. Sizes remain within the viewport and preferences survive reopening/recreation. Listeners and handles are disposed with the panel.

Options are documented in SlideoverOptions: resizable (default true), resizeKey, minResizeSize and maxResizeSize. Native factory capability flags let the older CMS resize installer stand aside rather than adding a second handle. PMT's account fallback also checks for native support, and its original storage key is passed through.

40 focused native resize, dialog-key, component registry and layer tests pass. The standard Rollup full UMD/ESM development build succeeds. DCM and authorised Pinpointzero browser checks at 1440px/390px cover all four edges, Profile and Global XP drawers, one native handle, keyboard min/max bounds, no overflow and no JavaScript errors. Keyboard resize commits layout before restoring panel transitions.

DP owns the shared release, package version, generated types, published bundles and CMS dependency rollout. No version bump, package publication, tag or fleet rollout was performed. A development build of the existing 1.2.5 full UMD/ESM bundle is applied directly to DCM and Pinpointzero; preserve it until the native change is released. Original assets are staged under the session TMPDIR, including slideover-dcm-assets-9n_ystzv and slideover-native-assets-kmiu38ow. PMT compatibility changes are in dcms-marketplace feat/pmt-overview-geoip. Other managed sites were not changed.

Host-theme regression: native resize bounds override fixed CMS min/max dimensions while resizing and restore original inline constraints on destroy. The real authenticated Pinpointzero admin also has one native handle, no legacy duplicate, and resizes to 280px at desktop/phone widths.
