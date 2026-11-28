Rails.application.configure do
  config.x.product_name = ENV.fetch("PRODUCT_NAME", Rails.env.test? ? "Sure" : "Finança")
  config.x.brand_name = ENV.fetch("BRAND_NAME", "FOSS")

  # Settings for newly created households. The test suite keeps the upstream
  # US defaults its fixtures and assertions rely on.
  config.x.family_defaults = if Rails.env.test?
    {}
  else
    {
      currency: ENV.fetch("DEFAULT_CURRENCY", "BRL"),
      locale: ENV.fetch("DEFAULT_LOCALE", "pt-BR"),
      country: ENV.fetch("DEFAULT_COUNTRY", "BR"),
      date_format: ENV.fetch("DEFAULT_DATE_FORMAT", "%d/%m/%Y"),
      timezone: ENV.fetch("DEFAULT_TIMEZONE", "America/Sao_Paulo")
    }
  end
end
