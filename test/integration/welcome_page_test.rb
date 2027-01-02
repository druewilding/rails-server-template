require "test_helper"

class WelcomePageTest < ActionDispatch::IntegrationTest
  setup { get root_url }

  test "renders the klods page shell" do
    assert_response :success
    assert_select "div.klods-page"
    assert_select "header.klods-header"
    assert_select "aside.klods-sidebar"
    assert_select "main.klods-content h1", "Welcome!"
    assert_select "footer.klods-footer"
  end

  test "page title is set" do
    assert_select "title", "Home · Rails Server Template"
  end

  test "both menus have every page, and mark this one" do
    [".klods-sidebar", ".klods-bottom-nav"].each do |menu|
      assert_select "#{menu} a[href='/'][aria-current=page]", "Home"
      NavigationHelper::PAGES.each { |name, (path, _)| assert_select "#{menu} a[href='#{public_send(path)}']", name }
      assert_select "#{menu} [aria-current]", 1
    end
  end

  test "the sidebar has this page's headings" do
    assert_select ".klods-sidebar .klods-toc--sub a", 2
    css_select(".klods-sidebar .klods-toc--sub a").each { |link| assert_select "h2#{link["href"]}", link.text }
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
end
