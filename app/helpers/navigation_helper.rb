# The sidebar, and the menu along the bottom of a phone.
module NavigationHelper
  # Add your own pages here, and they turn up in both menus. Each has a path and an icon.
  PAGES = {
    "Home" => [:root_path, :home_icon],
    "Examples" => [:examples_path, :folder_icon]
  }.freeze

  def pages = PAGES.map { |name, (path, icon)| [name, public_send(path), public_send(icon)] }

  # request.path, and not current_page?, as that's never true after sending a form.
  def here?(path) = request.path == path

  # A heading that the sidebar links to, under the page's name.
  def section_heading(title, id: title.parameterize)
    section_headings[id] = title
    h2({id: id}, title)
  end

  def section_headings = @section_headings ||= {}
end
