require "test_helper"

class Family::RegionalDefaultsTest < ActiveSupport::TestCase
  setup do
    @original = Rails.configuration.x.family_defaults
    Rails.configuration.x.family_defaults = { currency: "BRL", locale: "pt-BR", country: "BR", date_format: "%d/%m/%Y", timezone: "America/Sao_Paulo" }
  end

  teardown do
    Rails.configuration.x.family_defaults = @original
  end

  test "a new household starts with the configured regional settings" do
    family = Family.new(name: "Silva")

    assert_equal "BRL", family.currency
    assert_equal "pt-BR", family.locale
    assert_equal "BR", family.country
    assert_equal "%d/%m/%Y", family.date_format
    assert_equal "America/Sao_Paulo", family.timezone
  end

  test "explicit choices win over the regional settings" do
    family = Family.new(name: "Smith", currency: "USD", locale: "en")

    assert_equal "USD", family.currency
    assert_equal "en", family.locale
    assert_equal "BR", family.country
  end

  test "existing households are left alone" do
    family = families(:empty)

    assert_equal family.currency, Family.find(family.id).currency
  end
end
