FPS := 60
MASTER := 5160x2160

# Each target builds the three sizes in order: 1080x1920 60fps, 1920x1080 60fps, 5160x2160 60fps.
# The 5160x2160 build is the 2.39:1 master, built with --best (the highest quality).
# All films except the trailer (which uses the game's own sound) are built with --synth fluidsynth.

define BUILD
	@for size in 1080x1920 1920x1080; do \
		python3 $(1) $(2) --size $$size --fps $(FPS) --synth fluidsynth; \
	done
	python3 $(1) $(2) --size $(MASTER) --fps $(FPS) --best --synth fluidsynth
endef

arch:
	$(call BUILD,make_arch.py,)

bike:
	$(call BUILD,make_bike.py,)

cat:
	$(call BUILD,make_cat.py,)

chestnut:
	$(call BUILD,make_yard.py,--film chestnut)

church:
	$(call BUILD,make_landmarks.py,--film church)

gardens:
	$(call BUILD,make_yard.py,--film gardens)

inside:
	$(call BUILD,make_inside.py,)

hanukkah:
	$(call BUILD,make_hanukkah.py,)

holiday:
	$(call BUILD,make_holiday.py,)

rebuilt:
	$(call BUILD,make_rebuilt.py,)

room:
	$(call BUILD,make_room.py,)

rowan:
	$(call BUILD,make_yard.py,--film rowan)

seasons:
	$(call BUILD,make_seasons.py,)

synagogue:
	$(call BUILD,make_landmarks.py,--film synagogue)

trailer:
	@for size in 1080x1920 1920x1080; do \
		python3 make_trailer.py --size $$size --fps $(FPS); \
	done
	python3 make_trailer.py --size $(MASTER) --fps $(FPS) --best

symphony:
	python3 make_symphony.py --movement all
	@for size in 1080x1920 1920x1080; do \
		python3 make_symphony.py --video --size $$size --fps $(FPS); \
	done
	python3 make_symphony.py --video --size $(MASTER) --fps $(FPS) --best

.PHONY: arch bike cat chestnut church gardens hanukkah holiday inside rebuilt room rowan seasons synagogue trailer symphony
