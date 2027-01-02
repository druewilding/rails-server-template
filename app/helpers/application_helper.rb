module ApplicationHelper
  # Shown in the header, the footer and every page's title.
  def app_name = "Rails Server Template"

  # Some code with a copy button in its corner. The id has to be the only one like it on the page.
  def copyable_code(id, code = nil, &block)
    div({class: "copyable"}, [
      code_block({id: id}, code, &block),
      copy_button({from: id, icon_only: true, size: "small", "aria-label": "Copy the code"})
    ])
  end
end
