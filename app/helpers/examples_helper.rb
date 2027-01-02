module ExamplesHelper
  # Shows app/views/examples/_<name>.html.haml, with its code underneath. The code is read from the file itself, so it's
  # always what made the example.
  def example(name)
    file = lookup_context.find(name, ["examples"], true)

    card({class: "example"}, [
      div(render("examples/#{name}")),
      details({variant: "button"}, [
        summary("Show the code"),
        stack({gap: 2}, [
          div(inline_code(file.short_identifier)),
          copyable_code("#{name.dasherize}-code", File.read(file.identifier).strip)
        ])
      ])
    ])
  end

  # Some code with a copy button in its corner. The id has to be the only one like it on the page.
  def copyable_code(id, code = nil, &block)
    div({class: "copyable"}, [
      code_block({id: id}, code, &block),
      copy_button({from: id, icon_only: true, size: "small", "aria-label": "Copy the code"})
    ])
  end
end
