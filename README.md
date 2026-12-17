# AOL CET IKEA (student prototype)

Concept furniture website for the course Commercializing Emerging Technology, Binus University Bandung (BC81, Group 3, 2026).
Not affiliated with IKEA. No real orders, payments or accounts. Product data copied from ikea.co.id on 18 Dec 2026 for study.

Plain HTML, CSS and JavaScript. No build step. Open index.html through any static web server, or publish with GitHub Pages.

## Features (emerging technologies)
1. Try It in Your Room: true-size 3D models (made with `tools/make_models.py` from published sizes) shown with Google `<model-viewer>` 4.4.0 (Apache-2.0, in `vendor/`), AR via WebXR, Scene Viewer (Android) and Quick Look (iPhone).
2. Ask Home Assistant: chatbot with a Naive Bayes intent classifier (English and Indonesian) trained in the browser, product lookup, and hand-off to a person.
3. Room Match: content-based recommender that scores furniture sets by style similarity, free floor space and budget.
4. Know Your Total Now: delivery fee, date, assembly and total on the product page.
5. Review & Earn Rewards: reviews, points, levels and badges (gamification).
