const STILL = "/characters/xiaomei/home-neo-chinese-v1.webp";

/** 首页角色：定稿高清静帧，直接展示。 */
export function HomeFigureStage() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={STILL}
      alt="小莓"
      width={1920}
      height={2560}
      decoding="async"
      fetchPriority="high"
      className="portrait-still h-auto max-h-64 w-auto min-w-0 max-w-full object-contain sm:max-h-72 lg:max-h-[52vh] lg:w-full lg:max-w-full"
    />
  );
}
