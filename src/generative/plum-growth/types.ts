/**
 * 梅花生长算法的共享类型定义。
 */

/** 平面坐标系中的一个点 */
export interface Point {
  /** x 坐标（像素） */
  x: number
  /** y 坐标（像素） */
  y: number
}

/**
 * 一根枝条（分形结构中的一条线段）。
 * 枝条由起点、长度、方向角唯一确定。
 */
export interface Branch {
  /** 枝条起点坐标 */
  start: Point
  /** 枝条长度（像素） */
  length: number
  /** 枝条方向角（弧度），相对水平向右的方向 */
  theta: number
}
