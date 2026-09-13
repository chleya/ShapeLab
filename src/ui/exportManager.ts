import { Canvas } from "../canvas";

export class ExportManager {
  static exportToPNG(filename: string = "shapelab-export.png", scale: number = 2): void {
    const svgElement = document.getElementById("canvas");
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const rect = svgElement.getBoundingClientRect();
      canvas.width = rect.width * scale;
      canvas.height = rect.height * scale;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 白色背景
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 绘制SVG
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // 转换为PNG并下载
      canvas.toBlob((blob) => {
        if (blob) {
          const pngUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = filename;
          link.href = pngUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(pngUrl);
        }
      }, "image/png");

      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  static exportToSVG(filename: string = "shapelab-export.svg"): void {
    const svgElement = document.getElementById("canvas");
    if (!svgElement) return;

    // 克隆SVG并清理不需要的属性
    const clone = svgElement.cloneNode(true) as SVGElement;
    
    // 移除marker和网格
    const markersGroup = clone.querySelector("#markers");
    if (markersGroup) markersGroup.remove();
    
    const gridGroup = clone.querySelector("#grid");
    if (gridGroup) gridGroup.remove();

    // 清理选中状态
    clone.querySelectorAll("[data-selected]").forEach((el) => {
      el.removeAttribute("data-selected");
      el.removeAttribute("data-original-stroke");
      el.removeAttribute("stroke");
    });

    // 清理内部属性
    clone.querySelectorAll("[data-layer-name]").forEach((el) => {
      el.removeAttribute("data-layer-visible");
      el.removeAttribute("data-layer-locked");
      el.removeAttribute("data-layer-opacity");
    });

    // 清理组属性
    clone.querySelectorAll("[data-group]").forEach((el) => {
      el.removeAttribute("data-group");
    });

    // 序列化SVG
    const svgData = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  static copyToClipboard(): void {
    const svgElement = document.getElementById("canvas");
    if (!svgElement || !navigator.clipboard?.write) {
      alert("您的浏览器不支持剪贴板操作");
      return;
    }

    // 将SVG转换为文本
    const svgData = new XMLSerializer().serializeToString(svgElement);
    
    navigator.clipboard.writeText(svgData).then(() => {
      console.log("SVG 已复制到剪贴板");
    }).catch((err) => {
      console.error("复制失败:", err);
      alert("复制到剪贴板失败");
    });
  }

  static printCanvas(): void {
    const svgElement = document.getElementById("canvas");
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);

    iframe.onload = () => {
      const doc = iframe.contentDocument;
      if (!doc) return;
      
      doc.open();
      doc.write(`
        <html>
          <head><title>ShapeLab Print</title></head>
          <body style="margin:0;padding:20px;">
            ${svgData}
            <script>
              window.onload = function() {
                window.print();
                window.onafterprint = function() {
                  document.body.removeChild(window.frameElement);
                };
              };
            </script>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    };

    iframe.src = url;
  }
}
