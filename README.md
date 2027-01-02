# rails-server-template

> A minimal Rails starter with [klods-ruby](https://github.com/druewilding/klods-ruby) wired up and ready to go.

The Rails equivalent of [express-server-template](https://github.com/druewilding/express-server-template) — same page structure, same klods components, different runtime.

## What's included

- Rails 8.1 with no database (add one when you need it)
- [klods-ruby](https://github.com/druewilding/klods-ruby) — all builders available in every HAML view via Railtie
- [haml-rails](https://github.com/haml/haml-rails) — HAML template engine
- klods CSS and [klods-js](https://www.npmjs.com/package/klods-js), served by the app itself, so nothing changes until you update them
- A strict content security policy, which the klods components work with
- Page layout with header, sidebar, content area, and footer, and a menu along the bottom on phones
- Both menus come from one list of pages, and the sidebar also has the headings of the page you're on
- `content_for :title` for per-view page titles
- `/` — welcome page, with how to add a page and make the app your own
- `/examples` — cards, tabs, a dialog, a toast, a table, charts, and a form with validation, each with the code that made it
- `/api/v1/status` — JSON API status endpoint

## Getting started

You'll need the Ruby version in [`.ruby-version`](.ruby-version).

```sh
git clone https://github.com/druewilding/rails-server-template myapp
cd myapp
bundle install
bin/rails server
```

Open [http://localhost:3000](http://localhost:3000).

## Using klods

All builders are available in every HAML view and layout — no imports needed.

Use `do` blocks to nest components — the indentation mirrors the HTML structure:

```haml
= stack({ gap: 4 }) do
  = prose do
    = h1({ id: "section" }, "My Page")
    = p("Content goes here.")
  = cluster({ gap: 2 }) do
    = button({ variant: "primary" }, "Save")
    = button("Cancel")
```

Set the title, and add headings to the sidebar, from any view:

```haml
- content_for :title, "My Page"

= stack({ gap: 4 }) do
  = prose do
    = h1("My Page")
    = section_heading("First part")
    = p("Content goes here.")
```

`section_heading` makes an `h2` that the sidebar links to. To put a new page in the menus, add it to `PAGES` in `app/helpers/navigation_helper.rb`.

See the [klods-ruby docs](https://github.com/druewilding/klods-ruby) for the full component API.

## Key files

| File                                             | Purpose                                          |
| ------------------------------------------------ | ------------------------------------------------ |
| `app/views/layouts/application.html.haml`        | Page shell (header, sidebar, content, footer)    |
| `app/views/welcome/index.html.haml`              | Welcome page — replace with your own views       |
| `app/views/examples/`                            | The examples, one file for each                  |
| `app/helpers/navigation_helper.rb`               | The pages in the menus                           |
| `app/models/message.rb`                          | A model without a database, for the example form |
| `app/controllers/api/v1/status_controller.rb`    | JSON API                                         |
| `config/routes.rb`                               | All routes                                       |
| `config/importmap.rb`                            | JavaScript modules                               |
| `app/javascript/application.js`                  | Loads the JavaScript                             |
| `config/initializers/content_security_policy.rb` | What a page may load                             |

## Light and dark

Pages follow each visitor's light or dark setting. To choose a theme yourself, set it in `app/views/layouts/application.html.haml`, and take out the `color-scheme` line:

```haml
%html{ lang: "en", "data-theme": "playful" }
```

The themes are `light`, `dark`, `playful` and `brutalist`.

## Removing the examples

When you're done with them, delete their files:

```sh
rm -r app/views/examples app/controllers/examples_controller.rb app/helpers/examples_helper.rb app/models/message.rb
rm test/integration/examples_page_test.rb test/models/message_test.rb test/system/examples_test.rb
```

Then take out the lines that lead to them:

- `resources :examples` in `config/routes.rb`
- `"Examples"` in `app/helpers/navigation_helper.rb`
- The "See the examples" button in `app/views/welcome/index.html.haml`
- `"Examples"` in `app/views/welcome/_menus.html.haml`, which shows how to add a page
- The `.example` styles in `app/assets/stylesheets/application.css`

## Loading things from other sites

The content security policy only allows what comes from the app itself. That also means no inline JavaScript, such as `onclick`, and no inline `style` attributes. If something you add doesn't load, the browser's console says what was blocked. Copy it into `vendor/`, or allow the site in `config/initializers/content_security_policy.rb`.

## Adding a database

```sh
bundle add sqlite3  # or pg, mysql2, etc.
bin/rails generate model ...
```

You'll also need to add `gem "activerecord"` and configure `config/database.yml`.

## Development

```sh
bin/rails server           # start dev server
bin/rails routes           # list all routes
bin/rails test             # run controller and integration tests
bin/rails test:system      # run system tests (requires Chrome)
bin/standardrb             # check style
bin/standardrb --fix       # auto-fix style
bin/update-klods           # get the latest klods CSS and JavaScript
```

## Licence

[MIT](LICENSE)
