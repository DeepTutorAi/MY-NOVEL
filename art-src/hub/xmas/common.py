# Packs what every place shares: the clouds and the people.
import numpy as np, json; from packer import write
write("common", {"clouds": np.load("wip/clouds.npy").astype(np.uint8), "people": np.load("people/people.npy")}, {"poses": json.load(open("people/people.json"))["poses"]})
