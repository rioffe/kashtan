FPS := 60
SIZES := 1080x1920 1920x1080 5160x2160

# Each target builds the three sizes in order: 1080x1920 60fps, 1920x1080 60fps, 5160x2160 60fps.
# All films except the trailer (which uses the game's own sound) are built with --synth fluidsynth.

define BUILD
	@for size in $(SIZES); do \
		python3 $(1) $(2) --size $$size --fps $(FPS) --synth fluidsynth; \
	done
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

holiday:
	$(call BUILD,make_holiday.py,)

room:
	$(call BUILD,make_room.py,)

seasons:
	$(call BUILD,make_seasons.py,)

synagogue:
	$(call BUILD,make_landmarks.py,--film synagogue)

trailer:
	@for size in $(SIZES); do \
		python3 make_trailer.py --size $$size --fps $(FPS); \
	done

.PHONY: arch bike cat chestnut church gardens holiday room seasons synagogue trailer
