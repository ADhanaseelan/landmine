import serial

try:
    ser = serial.Serial("COM3", 115200, timeout=1)
    print("COM3 OPEN OK!")
except Exception as e:
    print("ERROR opening COM3:", e)
    quit()

print("Reading data... press CTRL+C to stop")

while True:
    line = ser.readline().decode(errors="ignore").strip()
    if line != "":
        print(">>", line)
