from models import Level, Platform, Ring, Enemy

class GameService:
    
    @staticmethod
    def generate_level(level_id: int) -> Level:
        """Generate level data based on level ID"""
        
        if level_id == 1:
            return Level(
                id=1,
                name="Green Hill Zone",
                platforms=[
                    Platform(x=200, y=450, width=200, height=20),
                    Platform(x=500, y=350, width=150, height=20),
                    Platform(x=800, y=400, width=180, height=20),
                    Platform(x=1100, y=300, width=120, height=20),
                    Platform(x=1350, y=380, width=200, height=20),
                    Platform(x=1700, y=280, width=150, height=20),
                    Platform(x=2000, y=320, width=180, height=20),
                    Platform(x=2300, y=400, width=200, height=20),
                    Platform(x=2600, y=250, width=150, height=20)
                ],
                rings=[
                    Ring(x=250, y=400),
                    Ring(x=300, y=380),
                    Ring(x=550, y=300),
                    Ring(x=600, y=280),
                    Ring(x=850, y=350),
                    Ring(x=900, y=330),
                    Ring(x=1150, y=250),
                    Ring(x=1400, y=330),
                    Ring(x=1450, y=310),
                    Ring(x=1750, y=230),
                    Ring(x=2050, y=270),
                    Ring(x=2100, y=250),
                    Ring(x=2350, y=350),
                    Ring(x=2400, y=330),
                    Ring(x=2650, y=200)
                ],
                background_color="#87CEEB"
            )
        
        elif level_id == 2:
            return Level(
                id=2,
                name="Marble Zone",
                platforms=[
                    Platform(x=150, y=480, width=100, height=20),
                    Platform(x=350, y=420, width=120, height=20),
                    Platform(x=600, y=380, width=100, height=20),
                    Platform(x=850, y=320, width=150, height=20),
                    Platform(x=1100, y=280, width=100, height=20),
                    Platform(x=1300, y=350, width=120, height=20),
                    Platform(x=1550, y=300, width=100, height=20),
                    Platform(x=1800, y=250, width=150, height=20),
                    Platform(x=2100, y=350, width=120, height=20),
                    Platform(x=2400, y=280, width=100, height=20),
                    Platform(x=2650, y=320, width=150, height=20)
                ],
                rings=[
                    Ring(x=180, y=430),
                    Ring(x=380, y=370),
                    Ring(x=420, y=350),
                    Ring(x=630, y=330),
                    Ring(x=880, y=270),
                    Ring(x=920, y=250),
                    Ring(x=1130, y=230),
                    Ring(x=1330, y=300),
                    Ring(x=1380, y=280),
                    Ring(x=1580, y=250),
                    Ring(x=1830, y=200),
                    Ring(x=1880, y=180),
                    Ring(x=2130, y=300),
                    Ring(x=2430, y=230),
                    Ring(x=2680, y=270),
                    Ring(x=2730, y=250),
                    Ring(x=2780, y=230)
                ],
                background_color="#8B4513"
            )
        
        elif level_id == 3:
            return Level(
                id=3,
                name="Sky Zone",
                platforms=[
                    Platform(x=100, y=450, width=80, height=15),
                    Platform(x=250, y=380, width=90, height=15),
                    Platform(x=450, y=320, width=80, height=15),
                    Platform(x=650, y=280, width=100, height=15),
                    Platform(x=900, y=240, width=80, height=15),
                    Platform(x=1150, y=300, width=90, height=15),
                    Platform(x=1400, y=250, width=80, height=15),
                    Platform(x=1650, y=200, width=100, height=15),
                    Platform(x=1900, y=280, width=90, height=15),
                    Platform(x=2200, y=220, width=80, height=15),
                    Platform(x=2450, y=180, width=100, height=15),
                    Platform(x=2700, y=240, width=90, height=15)
                ],
                rings=[
                    Ring(x=130, y=400),
                    Ring(x=280, y=330),
                    Ring(x=320, y=310),
                    Ring(x=480, y=270),
                    Ring(x=680, y=230),
                    Ring(x=720, y=210),
                    Ring(x=930, y=190),
                    Ring(x=1180, y=250),
                    Ring(x=1220, y=230),
                    Ring(x=1430, y=200),
                    Ring(x=1680, y=150),
                    Ring(x=1720, y=130),
                    Ring(x=1930, y=230),
                    Ring(x=1980, y=210),
                    Ring(x=2230, y=170),
                    Ring(x=2480, y=130),
                    Ring(x=2520, y=110),
                    Ring(x=2730, y=190),
                    Ring(x=2780, y=170)
                ],
                background_color="#87CEFA",
                width=3200
            )
        
        # Default fallback level
        return GameService.generate_level(1)