# rails-server-template — CLAUDE.md

## What this is

A minimal Rails 8.1 starter with [klods-ruby](https://github.com/druewilding/klods-ruby) and HAML wired up. No database by default. The Rails equivalent of `express-server-template`.

## Stack

- **Rails 8.1** — no database configured by default
- **klods-ruby** — all builders available in every view via Railtie (no imports needed)
- **haml-rails** — HAML template engine; all views are `.html.haml`
- **klods CSS** and **klods-js** — copies in `vendor/`, served by the app itself
- **StandardRB** — zero-config Ruby style linter

## Project layout

```
app/
  controllers/
    application_controller.rb          base controller
    welcome_controller.rb              the welcome page (/)
    examples_controller.rb             the examples, and their form
    api/v1/status_controller.rb        JSON health endpoint
  views/
    layouts/application.html.haml      page shell (header, sidebar, content, footer, bottom menu)
    examples/                          one file for each example
    welcome/index.html.haml            welcome page — replace with your own views
  helpers/
    navigation_helper.rb               the pages in the menus
  models/
    message.rb                         a model without a database
config/
  routes.rb                            all routes
  importmap.rb                         JavaScript modules, including klods-js and klods-ruby
  initializers/
    content_security_policy.rb         what a page may load
vendor/
  assets/stylesheets/klods.css         klods CSS, with its fonts
  javascript/klods-js.js               klods-js
```

## Routes

| Route                | Handler                          | Purpose                     |
| -------------------- | -------------------------------- | --------------------------- |
| `GET /`              | `WelcomeController#index`        | welcome page                |
| `GET /examples`      | `ExamplesController#index`       | examples, with their code   |
| `POST /examples`     | `ExamplesController#create`      | the example form            |
| `GET /api/v1/status` | `Api::V1::StatusController#show` | JSON `{status, message}`    |
| `GET /up`            | `rails/health#show`              | Rails built-in health check |

## HAML + klods patterns

All klods builders are available in every view — no include needed.

**Block syntax** (preferred for nesting):
```haml
= stack({ gap: 4 }) do
  = prose do
    = h1({ id: "welcome" }, "Welcome!")
    = p("Some text.")
  = cluster({ gap: 2 }) do
    = button({ variant: "primary" }, "Save")
    = button("Cancel")
```

**Variable assignment** (for one-liners or reuse):
```haml
- actions = cluster({ gap: 2 }, [button({ variant: "primary" }, "Save"), button("Cancel")])
= stack({ gap: 4 }) do
  = prose do
    = h1("Title")
  = actions
```

**One rule**: `=` output lines must be a single Ruby expression. Multi-line array literals break under HAML 6 because it inserts a semicolon after `[`. Use `do` blocks or `- var =` instead.

**Forms** — `Klods::FormBuilder` is the default. Use `f.klods_field` for `<input>` elements, `f.klods_textarea` for textareas, and `f.klods_select` for selects:
```haml
= form_with model: @user do |f|
  = stack({ gap: 4 }) do
    = f.klods_field :email, label: "Email", type: :email
    = f.klods_field :password, label: "Password", type: :password, required: true
    = f.klods_select :role, [["Admin", "admin"], ["User", "user"]], label: "Role"
    = f.klods_textarea :bio, label: "Bio", help: "A short description."
    = f.klods_submit "Save"
```
`klods_field` `type:` accepts `:text` (default), `:email`, `:password`, `:tel`, `:url`, `:number`, `:date`, `:search`. Validation errors from `object.errors` are shown automatically on all three methods.

**Per-view title and headings**:
```haml
- content_for :title, "My Page"

= section do
  = prose do
    = h1("My Page")
    = section_heading("First part")
```
`section_heading` makes an `h2` with an `id`, and lists it in the sidebar under the page's name.

**Alerts** — Rails' own `alert` helper, for flash messages, hides klods' one. Write `alert_box({ variant: "info" }, "…")` instead.

## Examples

`example("name")` shows `app/views/examples/_name.html.haml` with its code underneath, read from the file itself. To add one, make the file and put its name in `app/views/examples/index.html.haml`.

`copyable_code("some-id", "…")`, in `ApplicationHelper`, shows any code with a copy button in its corner. The README has the list of what to delete to remove the examples: keep it in step, and keep their tests out of the other test files.

The form example has a model without a database (`app/models/message.rb`), which shows validation errors from a `create` action inside a Turbo Frame.

## klods CSS and JavaScript

Don't edit the copies in `vendor/`. `bin/update-klods` replaces them with the latest from npm. Updating gems doesn't.

The content security policy only allows scripts, styles, images and fonts from the app itself, and blocks inline JavaScript and inline `style` attributes:

- `Klods.inline_js = false` (`config/initializers/klods.rb`) makes klods' modals, tabs, toasts and tooltips use data attributes, and the gem's own script, which `application.js` imports, makes them work
- An `onclick` of your own doesn't work: use a Stimulus controller
- Use classes instead of `style`
- To use something from another site, copy it into `vendor/`, or add the site to `config/initializers/content_security_policy.rb`

## Layout structure

`application.html.haml` builds the page shell with klods blocks:

```haml
= page({ sidebar: true }) do
  = header do ...
  = sidebar do
    = render "layouts/sidebar"
  = content do
    = Klods::Core.raw(yield)
  = footer(app_name)
  = render "layouts/bottom_nav"
```

- **Every page is in `NavigationHelper::PAGES`**, with its path and icon. Both menus are made from it. The bottom one only shows on phones, has the first four, and its "Menu" button opens the sidebar
- `app_name`, in `ApplicationHelper`, is used in the header, the footer and every title

`Klods::Core.raw(...)` is needed when wrapping already-rendered HTML (from `yield` or `content_for`) so it isn't double-escaped.

## Commands

```sh
bin/rails server              # start dev server (http://localhost:3000)
bin/rails routes              # list all routes
bin/rails test                # controller and integration tests
bin/rails test:system         # browser tests (requires Chrome)
bin/standardrb                # check style
bin/standardrb --fix          # auto-fix style
bin/brakeman                  # security scan
bin/update-klods              # latest klods CSS and JavaScript
```

## Adding a database

```sh
bundle add pg  # or sqlite3, mysql2
# configure config/database.yml
bin/rails generate model ...
```
