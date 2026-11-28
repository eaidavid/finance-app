# A short "how this screen works" explainer at the top of a page: a title and
# a few numbered steps. It opens the first time, then remembers in the browser
# when someone collapses it, leaving a one-line summary they can reopen.
class DS::PageGuide < DesignSystemComponent
  attr_reader :key, :title, :steps, :icon_name, :opts

  def initialize(key:, title:, steps:, icon: "lightbulb", **opts)
    @key = key
    @title = title
    @steps = steps
    @icon_name = icon
    @opts = opts
  end

  def storage_key
    "page-guide:#{key}"
  end

  def columns_class
    { 1 => "md:grid-cols-1", 2 => "md:grid-cols-2" }.fetch(steps.size, "md:grid-cols-3")
  end

  def container_classes
    class_names("group rounded-xl bg-brand-subtle", opts[:class])
  end
end
