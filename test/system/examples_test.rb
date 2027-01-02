require "application_system_test_case"

class ExamplesTest < ApplicationSystemTestCase
  setup { visit examples_url }

  test "both menus lead here" do
    visit root_url
    within(".klods-sidebar") { click_on "Examples" }
    assert_title "Examples · Rails Server Template"
    within(".klods-sidebar") do
      assert_selector "[aria-current=page]", text: "Examples"
      click_on "Charts"
    end
    assert_current_path(/#charts\z/, url: true)

    on_a_phone do
      visit root_url
      within(".klods-bottom-nav") { click_on "Examples" }
      assert_selector "h1", text: "Examples"
    end
  end

  test "the tabs, the dialog and the toast work" do
    click_on "Crochet"
    assert_text "One hook"

    click_on "Unravel…"
    within("dialog") { click_on "Keep it" }
    assert_no_selector "dialog"

    click_on "Finish a row"
    assert_selector ".klods-toast", text: "Row finished."
  end

  test "the form checks what's typed, without leaving the page" do
    fill_in "Name", with: "Ada"
    fill_in "Email", with: "ada@example.com"
    fill_in "Message", with: "More wool."
    click_on "Send"
    assert_selector ".klods-error", text: "needs choosing"

    select "An idea", from: "What's it about?"
    click_on "Send"
    assert_text "Thanks, Ada!"
    assert_field "Name", with: ""
  end

  test "the code can be copied" do
    find("summary", match: :first).click
    find("button[aria-label='Copy the code']", match: :first).click
    assert_selector ".klods-copy-button[data-copy-state=copied]"
  end
end
