"""
Flask app for Mycelium Orbital Shepherds — Phase 2 Prototype Dashboard

Serves static files and a simulated telemetry API.
"""
from flask import Flask, send_file, jsonify, send_from_directory, abort
import random, time, os

app = Flask(__name__, static_folder='static', static_url_path='/static')

PDF_PATH = '/mnt/data/MYCELIUM-ORBITAL-SHEPHERDS.pdf'


@app.route('/')
def index():
    return send_from_directory('.', 'index.html')


@app.route('/api/sim')
def api_sim():
    # Return randomized but realistic telemetry snapshot
    # In a real system this would be sensor-backed and timestamped
    now = int(time.time())
    altitude_km = random.uniform(520.0, 560.0)  # LEO-ish for demo
    inclination_deg = random.uniform(51.6, 52.6)
    debris_count = random.randint(1200, 1980)
    spore_units = random.randint(12000, 20000)
    fuel_pct = random.uniform(12.0, 92.0)
    mass_pct = random.uniform(3.0, 78.0)
    return jsonify({
        'timestamp': now,
        'altitude_km': round(altitude_km, 2),
        'inclination_deg': round(inclination_deg, 3),
        'debris_count': debris_count,
        'spore_units': spore_units,
        'fuel_pct': round(fuel_pct, 1),
        'mass_pct': round(mass_pct, 1),
    })


@app.route('/pdf')
def pdf():
    # Serve the pitch deck if available at the given path
    if os.path.exists(PDF_PATH):
        return send_file(PDF_PATH, as_attachment=False)
    else:
        # Graceful fallback if the file isn't present in the environment
        return abort(404, description=f"PDF not found at {PDF_PATH}. Place it there to enable /pdf.")


if __name__ == '__main__':
    # Development server for demo; suitable for local demo captures
    app.run(host='0.0.0.0', port=5000, debug=True)
