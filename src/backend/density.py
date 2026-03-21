import geopandas as gpd
import sklearn.cluster as KMeans
import numpy as np

# takes file of property polygons and assigns it to prop_areas variable
prop_areas = gpd.read_file("public\data\property-parcel-polygons.geojson")

# tells geopandas that the "Geom" column is a list of polygons
prop_areas = prop_areas.set_geometry("Geom")


areas = prop_areas['']