require "test_helper"

class DS::PageGuideTest < ViewComponent::TestCase
  test "renders the title and numbered steps, open by default" do
    render_inline(DS::PageGuide.new(key: "budgets", title: "How budgets work", steps: [ "Set income", "Split spending" ]))

    assert_selector "details[open][data-controller='DS--page-guide']"
    assert_selector "summary", text: "How budgets work"
    assert_selector "ol li", count: 2
    assert_selector "li", text: "Split spending"
  end

  test "remembers its state under a per-page storage key" do
    render_inline(DS::PageGuide.new(key: "goals", title: "Goals", steps: [ "One" ]))

    assert_selector "details[data-ds--page-guide-storage-key-value='page-guide:goals']"
  end
end
