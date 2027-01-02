require "test_helper"

class WelcomePageTest < ActionDispatch::IntegrationTest
  setup { get root_url }

  test "renders the klods page shell" do
    assert_select "div.klods-page"
    assert_select "header.klods-header"
    assert_select "aside.klods-sidebar"
    assert_select "main.klods-content"
    assert_select "footer.klods-footer"
  end

  test "page title is set" do
    assert_select "title", text: /Rails Server Template/
  end

  test "sidebar has a table of contents" do
    assert_select "ul.klods-toc"
    assert_select "a[href='#welcome']"
    assert_select "a[href='#getting-started']"
  end

  test "welcome heading is present" do
    assert_select "h1#welcome"
  end

  test "klods docs button links out" do
    assert_select "a.klods-button[href*='druewilding.com/klods']"
  end

  test "everything on the page comes from the app itself" do
    assert_select "link[rel=stylesheet][href^='/assets/klods']"
    assert_select "link[rel=stylesheet]:not([href^='/'])", count: 0
    imports = JSON.parse(css_select("script[type=importmap]").text)["imports"]
    assert_includes imports.keys, "klods-js"
    assert_includes imports.keys, "klods-ruby"
    assert imports.values.all? { |address| address.start_with?("/") }
  end

  test "the security policy only allows scripts from the app" do
    policy = response.headers["Content-Security-Policy"]
    assert_match(/default-src 'none'/, policy)
    assert_match(/script-src 'self' 'nonce-[^']+'(;|$)/, policy)
    assert_no_match(/unsafe|https:/, policy)
  end

  test "API status button is present" do
    assert_select "a.klods-button[href='/api/v1/status']"
  end
end
