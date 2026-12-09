# Resizable Slideovers

**Every slideover can now be resized.** A handle on the inner edge lets people drag a panel
wider or narrower (or taller and shorter for top and bottom panels), and the size they choose
is remembered next time it opens.

↔️ **Drag or keyboard**

*   Drag the handle with a mouse, finger or pen. With the handle focused, the arrow keys move it
    32px (Shift for 96px), Home and End jump to the smallest and largest sizes, and a
    double-click puts the panel back to its normal size.

*   Sizes stay inside the screen, so a panel is always usable on a phone. The handle is the
    last Tab stop in the panel and is announced as a separator with its current size.

⚙️ **Options**

*   On by default. `resizable: false` turns it off for a panel; `resizeKey` sets the storage key
    for the remembered size; `minResizeSize` and `maxResizeSize` set the limits in pixels
    (280 wide or 160 high by default, never more than the screen).

*   Handles and listeners are removed with the panel, and `setSize()` / `setPosition()` keep
    working as before.

<!-- website -->

<p>Slideovers can now be resized: drag the inner edge, or use the arrow keys, Home and End on the handle. The size is remembered, stays inside the screen, and <code>resizable: false</code> turns it off.</p>
