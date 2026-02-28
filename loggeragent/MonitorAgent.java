import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.Locale;

public class MonitorAgent {


    private static final String server_ip = "18.188.130.73";
    private static final int server_port = 5002;
    private static final String agent_id = "java-node-01";

    public static void main(String[] args) {
        System.out.println("Starting Java Telemetry Agent : ");

        try (DatagramSocket socket = new DatagramSocket()) {
            InetAddress address = InetAddress.getByName(server_ip);
            
            long[] previousCpu = getCpuRawData();

            while (true) {
                System.out.println("Starting Cycle : ");

                String memData = getMemoryMetrics();
                long[] currentCpu = getCpuRawData();
                double cpuUsage = calculateCpuUsage(previousCpu, currentCpu);
                previousCpu = currentCpu;
                
                long timestamp = System.currentTimeMillis() / 1000;

                String payload = String.format(Locale.US,
                    "{\"agent_id\": \"%s\", \"timestamp\": %d, \"metrics\": {\"cpu_usage_percent\": %.2f, %s}, \"status\": \"ACTIVE\"}",
                    agent_id, timestamp, cpuUsage, memData
                );
        
                byte[] buffer = payload.getBytes("UTF-8");
                DatagramPacket packet = new DatagramPacket(buffer, buffer.length, address, server_port);
                socket.send(packet);

                System.out.println("SENT: " + payload);

                Thread.sleep(5000);
            }
        } catch (Exception e) {
            System.err.println("CRITICAL NETWORK ERROR: " + e.getMessage());
            e.printStackTrace();
        }
    }


    private static String getMemoryMetrics() {
        File memFile = new File("/proc/meminfo");
        if (!memFile.exists()) {
            return "\"memory_usage_percent\": 0.00, \"memory_total_kb\": 0, \"memory_free_kb\": 0";
        }

        long memTotal = 0;
        long memAvailable = 0;

        try (BufferedReader reader = new BufferedReader(new FileReader(memFile))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.startsWith("MemTotal:")) {
                    memTotal = Long.parseLong(line.trim().split("\\s+")[1]);
                } else if (line.startsWith("MemAvailable:")) {
                    memAvailable = Long.parseLong(line.trim().split("\\s+")[1]);
                }
            }
        } catch (Exception e) {
            System.err.println("Memory Read Error: " + e.getMessage());
            return "\"memory_usage_percent\": 0.00, \"memory_error\": true";
        }

        double usagePercent = 0;
        if (memTotal > 0) {
            usagePercent = ((double) (memTotal - memAvailable) / memTotal) * 100;
        }
        return String.format(Locale.US, "\"memory_usage_percent\": %.2f, \"memory_total_kb\": %d, \"memory_free_kb\": %d",
                usagePercent, memTotal, memAvailable);
    }

    private static long[] getCpuRawData() {
        File statFile = new File("/proc/stat");
        if (!statFile.exists()) {
            return new long[]{0, 0};
        }

        try (BufferedReader reader = new BufferedReader(new FileReader(statFile))) {
            String line = reader.readLine();
            if (line != null && line.startsWith("cpu ")) {
                String[] parts = line.trim().split("\\s+");
                
                long total = 0;
                for (int i = 1; i < parts.length; i++) {
                    total += Long.parseLong(parts[i]);
                }
                
                long idle = 0;
                if (parts.length > 4) {
                    idle = Long.parseLong(parts[4]);
                }
                
                return new long[]{idle, total}; 
            }
        } catch (Exception e) {
            System.err.println("CPU Read Error: " + e.getMessage());
        }
        return new long[]{0, 0};
    }

    private static double calculateCpuUsage(long[] prev, long[] curr) {
        long totalDiff = curr[1] - prev[1];
        long idleDiff = curr[0] - prev[0];
        if (totalDiff > 0) {
            return ((double)(totalDiff - idleDiff) / totalDiff) * 100.0;
        } else {
            return 0.0;
        }
    }
}