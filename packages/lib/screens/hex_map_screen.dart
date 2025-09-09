import 'package:flutter/material.dart';
import 'package:mapbox_gl/mapbox_gl.dart';

const MAPBOX_TOKEN = String.fromEnvironment('MAPBOX_PUBLIC_TOKEN', defaultValue: 'MISSING');

class HexMapScreen extends StatefulWidget {
  const HexMapScreen({super.key});
  @override
  State<HexMapScreen> createState() => _HexMapScreenState();
}

class _HexMapScreenState extends State<HexMapScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: MapboxMap(
        accessToken: MAPBOX_TOKEN,
        styleString: 'mapbox://styles/insperative/cmehgalkz00m501s60ikwgmi9',
        initialCameraPosition: const CameraPosition(
          target: LatLng(54.6872, 25.2797),
          zoom: 12,
        ),
        onMapCreated: (c) {
          debugPrint('✅ map created');
          c.onStyleLoadedCallback = () {
            debugPrint('🎨 style loaded');
          };
        },
      ),
    );
  }
}
