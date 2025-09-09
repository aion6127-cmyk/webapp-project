import 'dart:async';
import 'dart:convert';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:mapbox_gl/mapbox_gl.dart';

enum MapScope { mine, gangs }
enum Gender { male, female, nonbinary, unknown }

class PlayerPin {
  final String id;
  final String initials;   // на кружке, если нет фото
  final int score;         // число очков
  final double lat, lng;
  final String colorHex;   // персональный цвет рамки, напр. "#F43F5E"
  
  PlayerPin({
    required this.id,
    required this.initials,
    required this.score,
    required this.lat,
    required this.lng,
    required this.colorHex,
  });
}

class MapScreen extends StatefulWidget {
  const MapScreen({super.key});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  static const String kToken = String.fromEnvironment('MAPBOX_PUBLIC_TOKEN', defaultValue: 'pk.XXX');
  static const String kStyle = MapboxStyles.MAPBOX_STREETS;

  MapboxMapController? _controller;
  MapScope _scope = MapScope.mine;
  final String _userId = 'user_123';
  final Gender _gender = Gender.unknown;
  
  // Заглушки прогресса
  int _level = 3;
  double _levelProgress = 0.42;

  @override
  void initState() {
    super.initState();
    final pfx = kToken.isEmpty ? '' : kToken.substring(0, kToken.length < 12 ? kToken.length : 12);
    print('🔑 token prefix=$pfx');
  }

  Future<void> _onMapCreated(MapboxMapController controller) async {
    _controller = controller;
    print('🎨 Map created, waiting for style...');
  }

  Future<void> _onStyleLoadedCallback() async {
    if (_controller == null) return;

    try {
      print('🎨 Style loaded, creating player layers...');
      await _installPlayerLayers();

      // Пример: подставим заглушечные данные (замени на реальные из API)
      await _updatePlayers([
        PlayerPin(id:"u1",initials:"AV",score:128,lat:54.6866,lng:25.2799,colorHex:"#EF4444"),
        PlayerPin(id:"u2",initials:"MS",score:75, lat:54.6878,lng:25.2822,colorHex:"#3B82F6"),
        PlayerPin(id:"u3",initials:"DK",score:92, lat:54.6855,lng:25.2815,colorHex:"#10B981"),
      ]);

    } catch (e) {
      print('❌ Error creating player layers: $e');
    }
  }

  Future<void> _installPlayerLayers() async {
    final c = _controller!;
    
    // 1) Источник с игроками (точки)
    await c.addSource(
      "players-src",
      GeojsonSourceProperties(
        data: {
          "type":"FeatureCollection",
          "features":[]
        },
        promoteId: "id",
      ),
    );

    // 2) Кружок-аватарка (рамка по персональному цвету)
    await c.addLayer(
      "players-src",
      "players-circles",
      const CircleLayerProperties(
        circleRadius: 14.0,
        circleColor: ["get","color"],              // цвет заливки = персональный
        circleOpacity: 0.9,
        circleStrokeColor: "#FFFFFF",              // белая окантовка
        circleStrokeWidth: 2.0,
      ),
    );

    // 3) Счёт рядом с кружком
    await c.addLayer(
      "players-src",
      "players-score",
      const SymbolLayerProperties(
        textField: ["get","scoreText"],
        textSize: 12.0,
        textOffset: [1.2, 0.0],                    // немного вправо от круга
        textColor: "#111111",
        textHaloColor: "#FFFFFF",
        textHaloWidth: 1.5,
        textAllowOverlap: true,
        textIgnorePlacement: true,
      ),
    );
  }

  Future<void> _updatePlayers(List<PlayerPin> players) async {
    final features = players.map((p)=> {
      "type":"Feature",
      "id": p.id,
      "geometry":{"type":"Point","coordinates":[p.lng, p.lat]},
      "properties":{
        "initials": p.initials,
        "scoreText": p.score.toString(),
        "color": p.colorHex
      }
    }).toList();

    await _controller!.setGeoJsonSource(
      "players-src",
      {"type":"FeatureCollection","features":features},
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          // Mapbox карта
          MapboxMap(
            accessToken: kToken,
            styleString: kStyle,
            onMapCreated: _onMapCreated,
            onStyleLoadedCallback: _onStyleLoadedCallback,
            onMapClick: (point, latLng) async {
              final feats = await _controller?.queryRenderedFeatures(
                point,
                ["players-circles", "players-score"],
                null,
              );
              if ((feats ?? []).isNotEmpty) {
                final props = feats!.first.properties;
                // TODO: открыть нижнюю карточку игрока (мини-дашборд)
                print('🎯 Player tapped: ${props['scoreText']} pts, ${props['initials']}');
                // showModalBottomSheet(... props['scoreText'], props['initials'] ...)
              }
            },
            initialCameraPosition: const CameraPosition(
              target: LatLng(54.6872, 25.2797),
              zoom: 12,
            ),
          ),

          // Верхняя панель: уровень + аватар
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  LevelBadge(
                    level: _level,
                    progress: _levelProgress,
                    onTap: () {
                      debugPrint('[UI] Open dashboard');
                    },
                  ),
                  PlayerAvatar(
                    userId: _userId,
                    gender: _gender,
                    size: 44,
                    onTap: () {
                      debugPrint('[UI] Open profile');
                    },
                  ),
                ],
              ),
            ),
          ),

          // Нижний свитчер: Мои / Банды
          Positioned(
            left: 16,
            right: 16,
            bottom: 24,
            child: _MapScopeSegment(
              value: _scope,
              onChanged: (v) {
                if (v == null) return;
                setState(() => _scope = v);
                debugPrint('[UI] scope=$_scope');
              },
            ),
          ),
        ],
      ),
    );
  }
}

class LevelBadge extends StatelessWidget {
  final int level;
  final double progress; // 0..1
  final VoidCallback? onTap;

  const LevelBadge({
    super.key,
    required this.level,
    required this.progress,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Уровень $level, прогресс ${(progress * 100).round()}%',
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            boxShadow: const [
              BoxShadow(
                blurRadius: 8,
                offset: Offset(0, 2),
                color: Color(0x14000000),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                width: 28,
                height: 28,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    CircularProgressIndicator(
                      value: progress.clamp(0, 1),
                      strokeWidth: 3,
                    ),
                    Text(
                      'Lv',
                      style: Theme.of(context).textTheme.labelSmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Text(
                '$level',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PlayerAvatar extends StatelessWidget {
  final String userId;
  final Gender gender;
  final double size;
  final VoidCallback? onTap;

  const PlayerAvatar({
    super.key,
    required this.userId,
    required this.gender,
    this.size = 44,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = _playerColor(userId, gender);
    return Semantics(
      label: 'Профиль',
      button: true,
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: color, width: 3),
            boxShadow: const [BoxShadow(blurRadius: 8, offset: Offset(0, 2), color: Color(0x14000000))],
            color: Colors.white,
          ),
          alignment: Alignment.center,
          child: Icon(Icons.person, size: size * 0.55),
        ),
      ),
    );
  }
}

class _MapScopeSegment extends StatelessWidget {
  final MapScope value;
  final ValueChanged<MapScope?> onChanged;

  const _MapScopeSegment({
    required this.value,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return CupertinoSlidingSegmentedControl<MapScope>(
      groupValue: value,
      onValueChanged: onChanged,
      backgroundColor: Colors.white,
      thumbColor: const Color(0xFFF5F5F7),
      children: const {
        MapScope.mine: Padding(
          padding: EdgeInsets.symmetric(vertical: 10, horizontal: 16),
          child: Text('Мои'),
        ),
        MapScope.gangs: Padding(
          padding: EdgeInsets.symmetric(vertical: 10, horizontal: 16),
          child: Text('Банды'),
        ),
      },
    );
  }
}

// === Цвет игрока по userId (детерминированно) ===
Color _playerColor(String userId, Gender gender) {
  const male = [0xFF1E88E5, 0xFF00ACC1, 0xFF43A047, 0xFF8E24AA];
  const female = [0xFFD81B60, 0xFF8E24AA, 0xFF5E35B1, 0xFF00897B];
  const nb = [0xFF00897B, 0xFF3949AB, 0xFF6D4C41, 0xFFF4511E];
  const unk = [0xFF546E7A, 0xFF039BE5, 0xFF7CB342, 0xFFFB8C00];
  List<int> palette = switch (gender) {
    Gender.male => male,
    Gender.female => female,
    Gender.nonbinary => nb,
    Gender.unknown => unk,
  };
  final idx = userId.hashCode.abs() % palette.length;
  return Color(palette[idx]);
}
