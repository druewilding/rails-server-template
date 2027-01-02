require "application_system_test_case"

class WelcomeTest < ApplicationSystemTestCase
  test "the menus go from page to page" do
    visit root_url
    assert_no_selector ".klods-bottom-nav"
    within(".klods-sidebar") { click_on "Examples" }
    assert_title "Examples · Rails Server Template"
    within(".klods-sidebar") do
      assert_selector "[aria-current=page]", text: "Examples"
      click_on "Charts"
    end
    assert_current_path(/#charts\z/, url: true)
  end

  test "a phone has a menu along the bottom, which opens the sidebar" do
    on_a_phone do
      visit root_url
      assert_no_selector ".klods-sidebar a"
      within(".klods-bottom-nav") { click_on "Examples" }
      assert_selector "h1", text: "Examples"

      click_on "Menu"
      within(".klods-sidebar") { click_on "Charts" }
      assert_no_selector ".klods-sidebar a"
    end
  end

  test "every page fits on a small phone" do
    on_a_phone do
      [root_path, examples_path].each do |path|
        visit path
        assert_selector "h1"
        page.execute_script("document.querySelectorAll('details').forEach((one) => (one.open = true))")
        assert_equal 360, evaluate_script("document.documentElement.scrollWidth"), "#{path} is too wide"
      end
    end
  end

  test "the security policy doesn't block anything" do
    [root_path, examples_path].each do |path|
      visit path
      assert_selector "h1"
      assert_equal true, evaluate_script("window.klodsRuby")
      assert_empty page.driver.browser.logs.get(:browser).map(&:message)
    end
  end

  test "API status button navigates to the status endpoint" do
    visit root_url
    click_on "API status"
    assert_current_path "/api/v1/status"
  end
end
