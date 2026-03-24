import geopandas as gpd
import pandas as pd
import numpy as np
import altair as alt

from sklearn.cluster import KMeans


# takes file of property polygons and assigns it to prop_areas variable
prop_areas = gpd.read_file("public\data\property-parcel-polygons.geojson")

# change temporarily to UTM 10 for calculations
area_m = prop_areas.to_crs(epsg=32610)
prop_areas['lot_area_sqm'] = area_m.geometry.area

# reshape into 2d array for kmeans model
areas = prop_areas['lot_area_sqm'].values.reshape(-1, 1)

# declare cluster amount of state for the model
kmeans = KMeans(n_clusters=3, random_state=1, n_init = 'auto')
prop_areas['cluster_label'] = kmeans.fit_predict(areas)


centers = kmeans.cluster_centers_.flatten()
sorted_indices = np.argsort(centers)

mapping = {
    sorted_indices[0]: 'S', 
    sorted_indices[1]: 'M', 
    sorted_indices[2]: 'L'
}

prop_areas['size_category'] = prop_areas['cluster_label'].map(mapping)

print(prop_areas[['lot_area_sqm', 'size_category']].head(10))

# visualisation raj wanted

df_viz = pd.DataFrame(prop_areas.drop(columns='geometry')).reset_index()

point_chart = alt.Chart(df_viz).mark_point(filled=True, size=40).encode(
    alt.X('lot_area_sqm:Q', title="Lot Area (sqm)"),
    alt.Y('index:Q', title="Parcel Index", axis=alt.Axis(labels=False)),
    alt.Color('size_category:N', 
              title="Assigned Category",
              scale=alt.Scale(domain=['S', 'M', 'L'], 
                            range=['#1f77b4', '#ff7f0e', '#2ca02c'])),
    tooltip=['lot_area_sqm', 'size_category']
).properties(
    title="Verification: Parcels Sorted and Assigned S, M, L",
    width=800,
    height=400
).interactive()

point_chart.save('cluster_point_graph.html')