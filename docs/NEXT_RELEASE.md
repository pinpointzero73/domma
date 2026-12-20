# Carousel base styles

🐛 **Elements**

*   Carousel: the base `.carousel` rule (clipped overflow, rounded corners, its own positioning context) applies again. A section comment in `elements.css` had lost its opening line, so browsers were discarding the rule.

<!-- website -->

Carousels get their clipped overflow and rounded corners back: a broken comment in elements.css had been hiding the base carousel rule.
