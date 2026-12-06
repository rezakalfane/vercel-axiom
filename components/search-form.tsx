import {
  FACET_FIELDS,
  getValues,
  type SearchParams,
} from "@/lib/search-params";

export default async function SearchForm({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const query =
    typeof params.q === "string"
      ? params.q
      : "";

  const maxPrice =
    typeof params.maxPrice === "string"
      ? params.maxPrice
      : "";

  const inStock = params.inStock === "true";

  return (
    <form action="/" method="get" className="search-form">
      <div className="search-field search-field-query">
        <label htmlFor="catalog-query" className="field-label">
          Search instruments
        </label>
        <input
          id="catalog-query"
          name="q"
          defaultValue={query}
          placeholder="Instrument, parameter or SKU"
          className="search-input"
        />
      </div>

      <div className="search-field search-field-price">
        <label htmlFor="catalog-max-price" className="field-label">
          Max price (€)
        </label>
        <input
          id="catalog-max-price"
          type="number"
          name="maxPrice"
          defaultValue={maxPrice}
          placeholder="No maximum"
          min="0"
          step="0.01"
          className="price-input"
        />
      </div>

      <label className="stock-filter">
        <input
          type="checkbox"
          name="inStock"
          value="true"
          defaultChecked={inStock}
        />
        In stock only
      </label>

      {FACET_FIELDS.flatMap((field) =>
        getValues(params[field.param]).map((value) => (
          <input
            key={`${field.param}:${value}`}
            type="hidden"
            name={field.param}
            value={value}
          />
        ))
      )}

      <button type="submit" className="btn-primary">
        Search
      </button>
    </form>
  );
}
