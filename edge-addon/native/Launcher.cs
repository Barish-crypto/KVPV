using System;
using System.IO;
using System.Diagnostics;
using System.Threading.Tasks;
class KvpvNativeHost {
  // Spawn failures used to be silent (exit 2, popup only saw a disconnect).
  // Record a bounded reason in .kvpv-live/host-status.json; the host
  // overwrites ops-status.json on a successful start. No paths/secrets.
  static void WriteSpawnError(string reason) {
    try {
      string dir=AppDomain.CurrentDomain.BaseDirectory;
      string stateDir=Path.GetFullPath(Path.Combine(dir,"..","..",".kvpv-live"));
      Directory.CreateDirectory(stateDir);
      long at=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
      string tmp=Path.Combine(stateDir,"host-status.json.tmp");
      File.WriteAllText(tmp,
        "{\"at\":"+at+",\"spawnError\":\""+reason+"\"}\n");
      string dst=Path.Combine(stateDir,"host-status.json");
      if(File.Exists(dst))File.Delete(dst);
      File.Move(tmp,dst);
    } catch {}
  }
  static void Relay(Stream input,Stream output) {
    byte[] bytes=new byte[8192];int n;
    while((n=input.Read(bytes,0,bytes.Length))>0){output.Write(bytes,0,n);output.Flush();}
  }
  static int Main(string[] args) {
    try {
      // Process.StandardInput tạo StreamWriter theo Console.InputEncoding.
      // UTF-8 có BOM sẽ phá 4 byte độ dài của Native Messaging.
      Console.InputEncoding=new System.Text.UTF8Encoding(false);
      Console.OutputEncoding=new System.Text.UTF8Encoding(false);
      string dir=AppDomain.CurrentDomain.BaseDirectory;
      string node=File.ReadAllText(Path.Combine(dir,"node-path.txt")).Trim('\uFEFF',' ','\r','\n','\t').Replace("\0","").Trim('"','\'','“','”','‘','’');
      // node-path.txt is a plain text file next to the exe; never spawn
      // whatever it says blindly. Only a local, absolute path to a real
      // node.exe is acceptable (install.ps1 writes Get-Command node's path).
      if(!Path.IsPathRooted(node)
         || node.StartsWith(@"\\")
         || !string.Equals(Path.GetFileName(node),"node.exe",StringComparison.OrdinalIgnoreCase)
         || !File.Exists(node)){WriteSpawnError("node_path_invalid");return 2;}
      string hostScript=Path.Combine(dir,"host.cjs");
      if(!File.Exists(hostScript)){WriteSpawnError("host_script_missing");return 2;}
      string origin=args.Length>0?args[0]:"";
      if(!System.Text.RegularExpressions.Regex.IsMatch(origin,@"^chrome-extension://[a-p]{32}/$")){WriteSpawnError("origin_invalid");return 2;}
      var start=new ProcessStartInfo(node,"\""+hostScript+"\" \""+origin+"\"");
      start.UseShellExecute=false;start.CreateNoWindow=true;start.RedirectStandardInput=true;start.RedirectStandardOutput=true;
      using(var child=Process.Start(start)) {
        Task.Factory.StartNew(()=>{try{Relay(Console.OpenStandardInput(),child.StandardInput.BaseStream);child.StandardInput.Close();}catch{} });
        Relay(child.StandardOutput.BaseStream,Console.OpenStandardOutput());child.WaitForExit();return child.ExitCode;
      }
    } catch(Exception e) {WriteSpawnError("launcher_exception");Console.Error.WriteLine(e.Message);return 1;}
  }
}
