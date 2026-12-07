const paths = {
  peashooter: 'assets/peashooter.png',
  sunflower: 'assets/sunflower.png',
  wallNut: 'assets/wall-nut.png',
  zombie: 'assets/zombie.png',
  pea: 'assets/pea.png',
};

export async function loadAssets() {
  const entries = await Promise.all(Object.entries(paths).map(([name, path]) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve([name, image]);
    image.onerror = () => reject(new Error(`角色素材加载失败：${path}`));
    image.src = path;
  })));
  return Object.fromEntries(entries);
}
