import type { ProductFacet } from "@/lib/products";

import {
  createPageUrl,
  FACET_FIELDS,
  getValues,
  type SearchParams,
} from "@/lib/search-params";

export default function FacetSidebar({
  facets,
  params,
}: {
  facets: ProductFacet[];
  params: SearchParams;
}) {
  return (
    <aside className="facet-sidebar">
      <h3>Filters</h3>

      <form key={createPageUrl(params)} action="/" method="get">
        {/* Preserve the main search constraints. */}

        {typeof params.q === "string" && (
          <input
            type="hidden"
            name="q"
            value={params.q}
          />
        )}

        {typeof params.maxPrice === "string" && (
          <input
            type="hidden"
            name="maxPrice"
            value={params.maxPrice}
          />
        )}

        {params.inStock === "true" && (
          <input
            type="hidden"
            name="inStock"
            value="true"
          />
        )}

        {FACET_FIELDS.map((field) => {
          const facet = facets.find(
            (item) => item.name === field.name
          );

          const selected = getValues(
            params[field.param]
          );

          const values = new Map(
            (facet?.values ?? []).map(
              (item) => [item.value, item]
            )
          );

          // Keep selected values removable even when
          // BigCommerce no longer returns them.

          for (const value of selected) {
            if (!values.has(value)) {
              values.set(value, {
                value,
                isSelected: true,
                productCount: 0,
              });
            }
          }

          if (values.size === 0) {
            return null;
          }

          return (
            <fieldset key={field.name}>
              <legend>{field.name}</legend>

              <div className="facet-options">
                {[...values.values()].map((item) => (
                  <label key={item.value}>
                    <input
                      type="checkbox"
                      name={field.param}
                      value={item.value}
                      defaultChecked={
                        selected.includes(item.value)
                      }
                    />

                    <span>{item.value}</span>

                    {facet?.values.some(
                      (value) => value.value === item.value
                    ) && (
                      <small>{item.productCount}</small>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        })}

        <button type="submit">
          Apply filters
        </button>
      </form>
    </aside>
  );
}
