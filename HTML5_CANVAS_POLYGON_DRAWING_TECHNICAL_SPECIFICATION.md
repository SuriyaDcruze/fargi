# HTML5 Canvas Polygon Drawing System - Technical Implementation Specification

## Executive Summary

This document provides the definitive technical specification for implementing the HTML5 Canvas-based polygon drawing system to replace the deprecated Google Maps Drawing API in the InteractiveGpsSelector component. This specification addresses the 10 critical architectural gaps identified and provides production-ready implementation guidance using the Google Maps OverlayView pattern.

**Document Version:** 1.0  
**Date:** September 11, 2025  
**Target Component:** `client/src/components/InteractiveGpsSelector.tsx`  
**API Replacement:** Google Maps Drawing API → HTML5 Canvas + OverlayView

---

## 1. Coordinate Conversion Architecture

### 1.1 Google Maps OverlayView Implementation

**Core Architecture Pattern:**
```typescript
class PolygonDrawingOverlay extends google.maps.OverlayView {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private projection: google.maps.MapCanvasProjection | null = null;
  
  constructor(
    private map: google.maps.Map,
    private onPolygonComplete: (points: PolygonPoint[]) => void,
    private onPolygonUpdate: (points: PolygonPoint[]) => void
  ) {
    super();
    this.setMap(map);
  }

  onAdd(): void {
    // Create canvas element
    this.canvas = document.createElement('canvas');
    this.canvas.style.position = 'absolute';
    this.canvas.style.pointerEvents = 'auto';
    this.canvas.style.left = '0';
    this.canvas.style.top = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    
    this.ctx = this.canvas.getContext('2d')!;
    
    // Add to overlay layer
    const panes = this.getPanes()!;
    panes.overlayMouseTarget.appendChild(this.canvas);
    
    // Set up event listeners
    this.setupEventListeners();
  }

  draw(): void {
    const projection = this.getProjection();
    if (!projection) return;
    
    this.projection = projection;
    this.updateCanvasSize();
    this.redrawPolygon();
  }

  onRemove(): void {
    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.cleanup();
  }
}
```

### 1.2 Projection Conversion Methods

**Core Conversion Functions:**
```typescript
interface CoordinateConverter {
  // GPS coordinates to canvas pixels
  latLngToPixel(latLng: google.maps.LatLng): Point2D;
  
  // Canvas pixels to GPS coordinates
  pixelToLatLng(pixel: Point2D): google.maps.LatLng;
  
  // Batch conversion for performance
  latLngsToPixels(latLngs: google.maps.LatLng[]): Point2D[];
  
  // Validation and bounds checking
  isValidCoordinate(latLng: google.maps.LatLng): boolean;
}

class CanvasCoordinateConverter implements CoordinateConverter {
  constructor(
    private projection: google.maps.MapCanvasProjection,
    private canvas: HTMLCanvasElement
  ) {}

  latLngToPixel(latLng: google.maps.LatLng): Point2D {
    const pixelPoint = this.projection.fromLatLngToDivPixel(latLng);
    if (!pixelPoint) throw new Error('Invalid coordinate conversion');
    
    return {
      x: pixelPoint.x,
      y: pixelPoint.y
    };
  }

  pixelToLatLng(pixel: Point2D): google.maps.LatLng {
    const divPixel = new google.maps.Point(pixel.x, pixel.y);
    const latLng = this.projection.fromDivPixelToLatLng(divPixel);
    if (!latLng) throw new Error('Invalid pixel conversion');
    
    return latLng;
  }

  latLngsToPixels(latLngs: google.maps.LatLng[]): Point2D[] {
    return latLngs.map(latLng => this.latLngToPixel(latLng));
  }

  isValidCoordinate(latLng: google.maps.LatLng): boolean {
    const lat = latLng.lat();
    const lng = latLng.lng();
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }
}
```

### 1.3 Projection Update Triggers

**Map Event Integration:**
```typescript
interface ProjectionUpdateSystem {
  initializeUpdateListeners(): void;
  handleProjectionChange(): void;
  handleBoundsChange(): void;
  handleZoomChange(): void;
}

class ProjectionUpdateManager implements ProjectionUpdateSystem {
  private updateThrottle: number = 16; // 60fps max
  private lastUpdate: number = 0;

  constructor(
    private map: google.maps.Map,
    private overlay: PolygonDrawingOverlay
  ) {}

  initializeUpdateListeners(): void {
    // Primary triggers for coordinate system changes
    this.map.addListener('bounds_changed', () => this.throttledUpdate());
    this.map.addListener('zoom_changed', () => this.throttledUpdate());
    this.map.addListener('projection_changed', () => this.throttledUpdate());
    this.map.addListener('center_changed', () => this.throttledUpdate());
  }

  private throttledUpdate(): void {
    const now = Date.now();
    if (now - this.lastUpdate < this.updateThrottle) return;
    
    this.lastUpdate = now;
    requestAnimationFrame(() => {
      this.overlay.updateProjection();
      this.overlay.redraw();
    });
  }

  handleProjectionChange(): void {
    // Force complete recalculation
    this.overlay.invalidateProjection();
    this.overlay.redraw();
  }

  handleBoundsChange(): void {
    // Update visible area calculations
    this.overlay.updateVisibleBounds();
    this.overlay.redraw();
  }

  handleZoomChange(): void {
    // Update handle sizes and hit test radii
    this.overlay.updateZoomDependentElements();
    this.overlay.redraw();
  }
}
```

---

## 2. Pan/Zoom Synchronization System

### 2.1 Canvas Tracking Architecture

**Real-time Synchronization:**
```typescript
interface CanvasSynchronizer {
  trackMapMovement(): void;
  updateCanvasPosition(): void;
  handleViewportChange(): void;
  optimizePerformance(): void;
}

class MapCanvasSynchronizer implements CanvasSynchronizer {
  private isUpdating: boolean = false;
  private pendingUpdate: boolean = false;
  private readonly SYNC_THROTTLE_MS = 8; // 120fps max

  constructor(
    private map: google.maps.Map,
    private canvas: HTMLCanvasElement,
    private overlay: PolygonDrawingOverlay
  ) {}

  trackMapMovement(): void {
    // High-frequency position tracking
    this.map.addListener('drag', () => this.scheduleUpdate());
    this.map.addListener('zoom_changed', () => this.scheduleUpdate());
    this.map.addListener('center_changed', () => this.scheduleUpdate());
    this.map.addListener('bounds_changed', () => this.scheduleUpdate());
    
    // Completion events
    this.map.addListener('dragend', () => this.forceUpdate());
    this.map.addListener('idle', () => this.forceUpdate());
  }

  private scheduleUpdate(): void {
    if (this.isUpdating) {
      this.pendingUpdate = true;
      return;
    }

    this.isUpdating = true;
    requestAnimationFrame(() => {
      this.performUpdate();
      this.isUpdating = false;
      
      if (this.pendingUpdate) {
        this.pendingUpdate = false;
        this.scheduleUpdate();
      }
    });
  }

  private performUpdate(): void {
    this.updateCanvasPosition();
    this.overlay.redraw();
  }

  updateCanvasPosition(): void {
    // Ensure canvas perfectly overlays the map
    const mapDiv = this.map.getDiv();
    const mapRect = mapDiv.getBoundingClientRect();
    
    this.canvas.style.left = '0px';
    this.canvas.style.top = '0px';
    this.canvas.width = mapRect.width * devicePixelRatio;
    this.canvas.height = mapRect.height * devicePixelRatio;
    this.canvas.style.width = `${mapRect.width}px`;
    this.canvas.style.height = `${mapRect.height}px`;
    
    // Scale context for high-DPI displays
    const ctx = this.canvas.getContext('2d')!;
    ctx.scale(devicePixelRatio, devicePixelRatio);
  }

  handleViewportChange(): void {
    this.updateCanvasPosition();
    this.overlay.updateProjection();
    this.overlay.redraw();
  }

  optimizePerformance(): void {
    // Implement viewport culling for large polygons
    // Only redraw elements visible in current viewport
    const bounds = this.map.getBounds();
    if (!bounds) return;
    
    this.overlay.setVisibleBounds(bounds);
  }
}
```

### 2.2 Throttling and Performance Optimization

**Update Throttling Strategy:**
```typescript
class UpdateThrottleManager {
  private updateQueue: Map<string, () => void> = new Map();
  private throttleTimers: Map<string, number> = new Map();
  
  constructor(private defaultThrottleMs: number = 16) {}

  throttledUpdate(key: string, updateFn: () => void, customThrottleMs?: number): void {
    const throttleMs = customThrottleMs || this.defaultThrottleMs;
    
    // Store the latest update function
    this.updateQueue.set(key, updateFn);
    
    // Clear existing timer if any
    const existingTimer = this.throttleTimers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }
    
    // Set new timer
    const timer = window.setTimeout(() => {
      const queuedUpdate = this.updateQueue.get(key);
      if (queuedUpdate) {
        queuedUpdate();
        this.updateQueue.delete(key);
      }
      this.throttleTimers.delete(key);
    }, throttleMs);
    
    this.throttleTimers.set(key, timer);
  }

  immediateUpdate(key: string): void {
    const existingTimer = this.throttleTimers.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.throttleTimers.delete(key);
    }
    
    const queuedUpdate = this.updateQueue.get(key);
    if (queuedUpdate) {
      queuedUpdate();
      this.updateQueue.delete(key);
    }
  }

  cleanup(): void {
    this.throttleTimers.forEach(timer => clearTimeout(timer));
    this.throttleTimers.clear();
    this.updateQueue.clear();
  }
}
```

---

## 3. Event Model & Input Handling System

### 3.1 Unified Pointer Event Architecture

**Multi-Input Event Handler:**
```typescript
interface PointerEventSystem {
  handlePointerEvent(event: PointerEvent): void;
  handleMouseEvent(event: MouseEvent): void;
  handleTouchEvent(event: TouchEvent): void;
  preventMapInteraction(prevent: boolean): void;
}

class UnifiedPointerEventHandler implements PointerEventSystem {
  private isDrawing: boolean = false;
  private isEditing: boolean = false;
  private activePointerId: number | null = null;
  private lastPointerPosition: Point2D | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private map: google.maps.Map,
    private polygonManager: PolygonManager
  ) {
    this.initializeEventListeners();
  }

  private initializeEventListeners(): void {
    // Pointer Events (modern browsers)
    if ('onpointerdown' in window) {
      this.canvas.addEventListener('pointerdown', this.handlePointerDown.bind(this));
      this.canvas.addEventListener('pointermove', this.handlePointerMove.bind(this));
      this.canvas.addEventListener('pointerup', this.handlePointerUp.bind(this));
      this.canvas.addEventListener('pointercancel', this.handlePointerCancel.bind(this));
    } else {
      // Fallback to mouse and touch events
      this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
      this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
      this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
      
      this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this));
      this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this));
      this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
    }

    // Context menu for vertex deletion
    this.canvas.addEventListener('contextmenu', this.handleContextMenu.bind(this));
    
    // Keyboard events for polygon completion
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
  }

  handlePointerEvent(event: PointerEvent): void {
    event.preventDefault();
    
    // Only handle primary pointer for drawing
    if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const point: Point2D = {
      x: (event.clientX - rect.left) * devicePixelRatio,
      y: (event.clientY - rect.top) * devicePixelRatio
    };

    switch (event.type) {
      case 'pointerdown':
        this.handlePointerStart(point, event.pointerId, event.button === 2);
        break;
      case 'pointermove':
        this.handlePointerMove(point);
        break;
      case 'pointerup':
        this.handlePointerEnd(point);
        break;
      case 'pointercancel':
        this.handlePointerCancel();
        break;
    }
  }

  private handlePointerStart(point: Point2D, pointerId: number, isRightClick: boolean): void {
    this.activePointerId = pointerId;
    this.lastPointerPosition = point;

    // Prevent map interaction during drawing/editing
    this.preventMapInteraction(true);

    if (isRightClick) {
      // Handle vertex deletion or context menu
      this.handleVertexDeletion(point);
      return;
    }

    const hitResult = this.polygonManager.hitTest(point);
    
    if (hitResult.type === 'vertex') {
      // Start vertex editing
      this.isEditing = true;
      this.polygonManager.startVertexEdit(hitResult.vertexIndex);
    } else if (hitResult.type === 'edge') {
      // Insert new vertex
      this.polygonManager.insertVertex(hitResult.edgeIndex, point);
      this.isEditing = true;
    } else if (this.polygonManager.isDrawingMode()) {
      // Add new vertex to polygon being drawn
      this.isDrawing = true;
      this.polygonManager.addVertex(point);
    }
  }

  private handlePointerMove(point: Point2D): void {
    this.lastPointerPosition = point;

    if (this.isEditing) {
      this.polygonManager.updateVertexPosition(point);
    } else if (this.isDrawing) {
      this.polygonManager.updatePreviewVertex(point);
    } else if (this.polygonManager.isDrawingMode()) {
      // Show preview line during drawing
      this.polygonManager.updatePreviewLine(point);
    }
  }

  private handlePointerEnd(point: Point2D): void {
    if (this.isEditing) {
      this.polygonManager.endVertexEdit();
      this.isEditing = false;
    } else if (this.isDrawing) {
      // Check for polygon completion
      if (this.polygonManager.shouldCompletePolygon(point)) {
        this.polygonManager.completePolygon();
        this.isDrawing = false;
      }
    }

    this.activePointerId = null;
    this.preventMapInteraction(false);
  }

  preventMapInteraction(prevent: boolean): void {
    const mapDiv = this.map.getDiv();
    
    if (prevent) {
      mapDiv.style.pointerEvents = 'none';
      this.canvas.style.pointerEvents = 'auto';
    } else {
      mapDiv.style.pointerEvents = 'auto';
      this.canvas.style.pointerEvents = 'auto';
    }
  }

  handleMouseEvent(event: MouseEvent): void {
    // Convert to PointerEvent format for unified handling
    const pointerEvent = {
      ...event,
      pointerId: 1,
      pressure: 0.5,
      tiltX: 0,
      tiltY: 0,
      twist: 0,
      pointerType: 'mouse' as const
    } as PointerEvent;

    this.handlePointerEvent(pointerEvent);
  }

  handleTouchEvent(event: TouchEvent): void {
    event.preventDefault();
    
    if (event.touches.length === 0) return;
    
    const touch = event.touches[0];
    const pointerEvent = {
      ...touch,
      pointerId: touch.identifier,
      pressure: touch.force || 0.5,
      tiltX: 0,
      tiltY: 0,
      twist: 0,
      pointerType: 'touch' as const,
      button: 0,
      buttons: 1
    } as PointerEvent;

    this.handlePointerEvent(pointerEvent);
  }
}
```

### 3.2 Map Panning Prevention System

**Selective Interaction Blocking:**
```typescript
class MapInteractionManager {
  private originalMapOptions: google.maps.MapOptions | null = null;
  private isBlocking: boolean = false;

  constructor(private map: google.maps.Map) {}

  preventMapInteraction(): void {
    if (this.isBlocking) return;

    // Store original map options
    this.originalMapOptions = {
      draggable: this.map.get('draggable'),
      zoomControl: this.map.get('zoomControl'),
      scrollwheel: this.map.get('scrollwheel'),
      disableDoubleClickZoom: this.map.get('disableDoubleClickZoom'),
      gestureHandling: this.map.get('gestureHandling')
    };

    // Disable map interactions
    this.map.setOptions({
      draggable: false,
      zoomControl: false,
      scrollwheel: false,
      disableDoubleClickZoom: true,
      gestureHandling: 'none'
    });

    this.isBlocking = true;
  }

  restoreMapInteraction(): void {
    if (!this.isBlocking || !this.originalMapOptions) return;

    // Restore original map options
    this.map.setOptions(this.originalMapOptions);
    
    this.originalMapOptions = null;
    this.isBlocking = false;
  }

  isMapInteractionBlocked(): boolean {
    return this.isBlocking;
  }
}
```

---

## 4. Vertex Editing UX System

### 4.1 Vertex Handle Management

**Interactive Vertex System:**
```typescript
interface VertexHandle {
  id: string;
  position: Point2D;
  latLng: google.maps.LatLng;
  radius: number;
  isVisible: boolean;
  isSelected: boolean;
  isDragging: boolean;
}

interface EdgeHandle {
  id: string;
  position: Point2D;
  edgeIndex: number;
  isVisible: boolean;
  isHovered: boolean;
}

class VertexEditingSystem {
  private vertexHandles: VertexHandle[] = [];
  private edgeHandles: EdgeHandle[] = [];
  private selectedVertexIndex: number = -1;
  private hoveredElementId: string | null = null;

  constructor(
    private coordinateConverter: CoordinateConverter,
    private canvas: HTMLCanvasElement
  ) {}

  updateVertexHandles(polygonPoints: PolygonPoint[]): void {
    this.vertexHandles = polygonPoints.map((point, index) => {
      const pixelPos = this.coordinateConverter.latLngToPixel(
        new google.maps.LatLng(point.lat, point.lng)
      );

      return {
        id: `vertex-${index}`,
        position: pixelPos,
        latLng: new google.maps.LatLng(point.lat, point.lng),
        radius: this.getHandleRadius(),
        isVisible: true,
        isSelected: index === this.selectedVertexIndex,
        isDragging: false
      };
    });

    this.updateEdgeHandles();
  }

  updateEdgeHandles(): void {
    this.edgeHandles = [];
    
    for (let i = 0; i < this.vertexHandles.length; i++) {
      const currentVertex = this.vertexHandles[i];
      const nextVertex = this.vertexHandles[(i + 1) % this.vertexHandles.length];
      
      const midPoint: Point2D = {
        x: (currentVertex.position.x + nextVertex.position.x) / 2,
        y: (currentVertex.position.y + nextVertex.position.y) / 2
      };

      this.edgeHandles.push({
        id: `edge-${i}`,
        position: midPoint,
        edgeIndex: i,
        isVisible: true,
        isHovered: false
      });
    }
  }

  private getHandleRadius(): number {
    // Zoom-independent handle size
    const zoom = this.map.getZoom() || 10;
    const baseRadius = 8;
    const scaleFactor = Math.max(0.5, Math.min(2.0, 15 / zoom));
    return baseRadius * scaleFactor;
  }

  hitTestVertex(point: Point2D): number {
    for (let i = 0; i < this.vertexHandles.length; i++) {
      const handle = this.vertexHandles[i];
      const distance = this.calculateDistance(point, handle.position);
      
      if (distance <= handle.radius + 5) { // 5px tolerance
        return i;
      }
    }
    return -1;
  }

  hitTestEdge(point: Point2D): number {
    const tolerance = 10; // 10px tolerance for edge selection
    
    for (let i = 0; i < this.edgeHandles.length; i++) {
      const handle = this.edgeHandles[i];
      const distance = this.calculateDistance(point, handle.position);
      
      if (distance <= tolerance) {
        return i;
      }
    }
    return -1;
  }

  insertVertexAtEdge(edgeIndex: number, point: Point2D): void {
    const latLng = this.coordinateConverter.pixelToLatLng(point);
    const insertIndex = edgeIndex + 1;
    
    // Insert new vertex
    this.vertexHandles.splice(insertIndex, 0, {
      id: `vertex-${insertIndex}`,
      position: point,
      latLng: latLng,
      radius: this.getHandleRadius(),
      isVisible: true,
      isSelected: true,
      isDragging: false
    });

    // Update IDs for subsequent vertices
    for (let i = insertIndex + 1; i < this.vertexHandles.length; i++) {
      this.vertexHandles[i].id = `vertex-${i}`;
    }

    this.selectedVertexIndex = insertIndex;
    this.updateEdgeHandles();
  }

  deleteVertex(vertexIndex: number): boolean {
    if (this.vertexHandles.length <= 3) {
      // Cannot delete if it would result in fewer than 3 vertices
      return false;
    }

    this.vertexHandles.splice(vertexIndex, 1);
    
    // Update IDs for subsequent vertices
    for (let i = vertexIndex; i < this.vertexHandles.length; i++) {
      this.vertexHandles[i].id = `vertex-${i}`;
    }

    // Adjust selected vertex index
    if (this.selectedVertexIndex >= vertexIndex) {
      this.selectedVertexIndex = Math.max(0, this.selectedVertexIndex - 1);
    }

    this.updateEdgeHandles();
    return true;
  }

  startVertexDrag(vertexIndex: number): void {
    if (vertexIndex >= 0 && vertexIndex < this.vertexHandles.length) {
      this.selectedVertexIndex = vertexIndex;
      this.vertexHandles[vertexIndex].isDragging = true;
      this.vertexHandles[vertexIndex].isSelected = true;
    }
  }

  updateVertexPosition(newPosition: Point2D): void {
    if (this.selectedVertexIndex >= 0 && this.selectedVertexIndex < this.vertexHandles.length) {
      const handle = this.vertexHandles[this.selectedVertexIndex];
      handle.position = newPosition;
      handle.latLng = this.coordinateConverter.pixelToLatLng(newPosition);
      
      this.updateEdgeHandles();
    }
  }

  endVertexDrag(): void {
    if (this.selectedVertexIndex >= 0 && this.selectedVertexIndex < this.vertexHandles.length) {
      this.vertexHandles[this.selectedVertexIndex].isDragging = false;
    }
  }

  private calculateDistance(p1: Point2D, p2: Point2D): number {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  getVertexPositions(): PolygonPoint[] {
    return this.vertexHandles.map((handle, index) => ({
      id: `point-${index}`,
      lat: handle.latLng.lat(),
      lng: handle.latLng.lng()
    }));
  }
}
```

### 4.2 Mobile Touch Interaction

**Touch-Optimized Vertex Editing:**
```typescript
class MobileVertexEditingSystem extends VertexEditingSystem {
  private longPressTimer: number | null = null;
  private longPressThreshold: number = 500; // 500ms for long press
  private touchTolerance: number = 15; // 15px tolerance for touch

  constructor(
    coordinateConverter: CoordinateConverter,
    canvas: HTMLCanvasElement
  ) {
    super(coordinateConverter, canvas);
  }

  handleTouchStart(point: Point2D): void {
    // Start long press timer for deletion
    this.longPressTimer = window.setTimeout(() => {
      this.handleLongPress(point);
    }, this.longPressThreshold);
  }

  handleTouchMove(point: Point2D): void {
    // Cancel long press if finger moves too much
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    // Continue with normal vertex dragging
    this.updateVertexPosition(point);
  }

  handleTouchEnd(point: Point2D): void {
    // Cancel long press timer
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }

    this.endVertexDrag();
  }

  private handleLongPress(point: Point2D): void {
    const vertexIndex = this.hitTestVertex(point);
    
    if (vertexIndex >= 0) {
      // Show delete confirmation or delete directly
      this.showDeleteConfirmation(vertexIndex);
    } else {
      const edgeIndex = this.hitTestEdge(point);
      if (edgeIndex >= 0) {
        // Insert new vertex
        this.insertVertexAtEdge(edgeIndex, point);
      }
    }
  }

  private showDeleteConfirmation(vertexIndex: number): void {
    // Mobile-specific delete confirmation
    // This could be a modal or vibration feedback
    if (confirm('Delete this vertex?')) {
      this.deleteVertex(vertexIndex);
    }
  }

  protected getHandleRadius(): number {
    // Larger handles for touch interaction
    return super.getHandleRadius() * 1.5;
  }

  protected getTouchTolerance(): number {
    return this.touchTolerance;
  }
}
```

---

## 5. Edge Cases & Geometry Management

### 5.1 Self-Intersection Detection and Handling

**Geometric Validation System:**
```typescript
interface GeometryValidator {
  validatePolygon(points: PolygonPoint[]): ValidationResult;
  checkSelfIntersection(points: PolygonPoint[]): IntersectionResult;
  ensureMinimumVertices(points: PolygonPoint[]): boolean;
  validateClosingBehavior(points: PolygonPoint[]): boolean;
}

interface ValidationResult {
  isValid: boolean;
  errors: GeometryError[];
  warnings: GeometryWarning[];
}

interface IntersectionResult {
  hasIntersection: boolean;
  intersectionPoints: Point2D[];
  intersectingSegments: [number, number][];
}

interface GeometryError {
  type: 'INSUFFICIENT_VERTICES' | 'SELF_INTERSECTION' | 'INVALID_COORDINATES';
  message: string;
  affectedVertices: number[];
}

interface GeometryWarning {
  type: 'SMALL_AREA' | 'NARROW_ANGLE' | 'LONG_EDGE';
  message: string;
  affectedVertices: number[];
}

class PolygonGeometryValidator implements GeometryValidator {
  private readonly MIN_VERTICES = 3;
  private readonly MAX_VERTICES = 1000;
  private readonly MIN_AREA_THRESHOLD = 1e-10; // Minimum polygon area
  private readonly MIN_ANGLE_THRESHOLD = 5; // Degrees

  validatePolygon(points: PolygonPoint[]): ValidationResult {
    const errors: GeometryError[] = [];
    const warnings: GeometryWarning[] = [];

    // Check minimum vertices
    if (points.length < this.MIN_VERTICES) {
      errors.push({
        type: 'INSUFFICIENT_VERTICES',
        message: `Polygon must have at least ${this.MIN_VERTICES} vertices`,
        affectedVertices: []
      });
    }

    // Check maximum vertices (performance)
    if (points.length > this.MAX_VERTICES) {
      warnings.push({
        type: 'LARGE_POLYGON',
        message: `Polygon has ${points.length} vertices, performance may be affected`,
        affectedVertices: []
      });
    }

    // Validate coordinates
    points.forEach((point, index) => {
      if (!this.isValidLatLng(point.lat, point.lng)) {
        errors.push({
          type: 'INVALID_COORDINATES',
          message: `Invalid coordinates at vertex ${index}`,
          affectedVertices: [index]
        });
      }
    });

    // Check self-intersection
    const intersectionResult = this.checkSelfIntersection(points);
    if (intersectionResult.hasIntersection) {
      errors.push({
        type: 'SELF_INTERSECTION',
        message: 'Polygon edges intersect',
        affectedVertices: intersectionResult.intersectingSegments.flat()
      });
    }

    // Check polygon area
    const area = this.calculatePolygonArea(points);
    if (area < this.MIN_AREA_THRESHOLD) {
      warnings.push({
        type: 'SMALL_AREA',
        message: 'Polygon area is very small',
        affectedVertices: []
      });
    }

    // Check for narrow angles
    this.checkNarrowAngles(points, warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  checkSelfIntersection(points: PolygonPoint[]): IntersectionResult {
    const intersectionPoints: Point2D[] = [];
    const intersectingSegments: [number, number][] = [];

    for (let i = 0; i < points.length; i++) {
      const seg1Start = points[i];
      const seg1End = points[(i + 1) % points.length];

      for (let j = i + 2; j < points.length; j++) {
        // Skip adjacent segments
        if (j === points.length - 1 && i === 0) continue;

        const seg2Start = points[j];
        const seg2End = points[(j + 1) % points.length];

        const intersection = this.lineSegmentIntersection(
          seg1Start, seg1End,
          seg2Start, seg2End
        );

        if (intersection) {
          intersectionPoints.push(intersection);
          intersectingSegments.push([i, j]);
        }
      }
    }

    return {
      hasIntersection: intersectionPoints.length > 0,
      intersectionPoints,
      intersectingSegments
    };
  }

  private lineSegmentIntersection(
    p1: PolygonPoint, p2: PolygonPoint,
    p3: PolygonPoint, p4: PolygonPoint
  ): Point2D | null {
    const x1 = p1.lng, y1 = p1.lat;
    const x2 = p2.lng, y2 = p2.lat;
    const x3 = p3.lng, y3 = p3.lat;
    const x4 = p4.lng, y4 = p4.lat;

    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    
    // Lines are parallel
    if (Math.abs(denom) < 1e-10) return null;

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

    // Check if intersection is within both line segments
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return {
        x: x1 + t * (x2 - x1),
        y: y1 + t * (y2 - y1)
      };
    }

    return null;
  }

  ensureMinimumVertices(points: PolygonPoint[]): boolean {
    return points.length >= this.MIN_VERTICES;
  }

  validateClosingBehavior(points: PolygonPoint[]): boolean {
    if (points.length < this.MIN_VERTICES) return false;

    // Check if first and last points are the same (auto-closing)
    const first = points[0];
    const last = points[points.length - 1];
    
    const distance = this.calculateDistance(
      { lat: first.lat, lng: first.lng },
      { lat: last.lat, lng: last.lng }
    );

    // If very close, consider as auto-closed
    return distance < 1e-10;
  }

  private isValidLatLng(lat: number, lng: number): boolean {
    return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 &&
           !isNaN(lat) && !isNaN(lng) && isFinite(lat) && isFinite(lng);
  }

  private calculatePolygonArea(points: PolygonPoint[]): number {
    if (points.length < 3) return 0;

    let area = 0;
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      area += points[i].lng * points[j].lat;
      area -= points[j].lng * points[i].lat;
    }
    return Math.abs(area) / 2;
  }

  private checkNarrowAngles(points: PolygonPoint[], warnings: GeometryWarning[]): void {
    for (let i = 0; i < points.length; i++) {
      const prev = points[(i - 1 + points.length) % points.length];
      const curr = points[i];
      const next = points[(i + 1) % points.length];

      const angle = this.calculateAngle(prev, curr, next);
      
      if (angle < this.MIN_ANGLE_THRESHOLD) {
        warnings.push({
          type: 'NARROW_ANGLE',
          message: `Narrow angle (${angle.toFixed(1)}°) at vertex ${i}`,
          affectedVertices: [i]
        });
      }
    }
  }

  private calculateAngle(p1: PolygonPoint, p2: PolygonPoint, p3: PolygonPoint): number {
    const v1 = { x: p1.lng - p2.lng, y: p1.lat - p2.lat };
    const v2 = { x: p3.lng - p2.lng, y: p3.lat - p2.lat };

    const dot = v1.x * v2.x + v1.y * v2.y;
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

    const cosAngle = dot / (mag1 * mag2);
    const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
    
    return angleRad * 180 / Math.PI;
  }

  private calculateDistance(p1: PolygonPoint, p2: PolygonPoint): number {
    const dx = p1.lng - p2.lng;
    const dy = p1.lat - p2.lat;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
```

### 5.2 Numerical Stability System

**High-Precision Coordinate Handling:**
```typescript
class NumericalStabilityManager {
  private readonly COORDINATE_PRECISION = 10; // 10 decimal places
  private readonly EPSILON = 1e-10;

  normalizeCoordinate(value: number): number {
    // Round to specified precision to avoid floating point errors
    return Math.round(value * Math.pow(10, this.COORDINATE_PRECISION)) / 
           Math.pow(10, this.COORDINATE_PRECISION);
  }

  areCoordinatesEqual(coord1: PolygonPoint, coord2: PolygonPoint): boolean {
    return Math.abs(coord1.lat - coord2.lat) < this.EPSILON &&
           Math.abs(coord1.lng - coord2.lng) < this.EPSILON;
  }

  validateCoordinateRange(lat: number, lng: number): boolean {
    return lat >= -90 && lat <= 90 && 
           lng >= -180 && lng <= 180 &&
           !isNaN(lat) && !isNaN(lng) &&
           isFinite(lat) && isFinite(lng);
  }

  sanitizePolygonPoints(points: PolygonPoint[]): PolygonPoint[] {
    return points
      .map(point => ({
        ...point,
        lat: this.normalizeCoordinate(point.lat),
        lng: this.normalizeCoordinate(point.lng)
      }))
      .filter((point, index, array) => {
        // Remove duplicate consecutive points
        if (index === 0) return true;
        return !this.areCoordinatesEqual(point, array[index - 1]);
      });
  }
}
```

---

## 6. Editing Handles Specification

### 6.1 Zoom-Independent Handle Sizing

**Dynamic Handle Management:**
```typescript
interface HandleRenderingSystem {
  calculateHandleSize(zoom: number): number;
  renderVertexHandles(ctx: CanvasRenderingContext2D, handles: VertexHandle[]): void;
  renderEdgeHandles(ctx: CanvasRenderingContext2D, handles: EdgeHandle[]): void;
  updateHandleStyles(isSelected: boolean, isHovered: boolean): HandleStyle;
}

interface HandleStyle {
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  radius: number;
  shadowBlur: number;
  shadowColor: string;
}

class HandleRenderingManager implements HandleRenderingSystem {
  private readonly BASE_HANDLE_SIZE = 8;
  private readonly MIN_HANDLE_SIZE = 6;
  private readonly MAX_HANDLE_SIZE = 12;
  private readonly HIT_TEST_BUFFER = 4;

  constructor(private map: google.maps.Map) {}

  calculateHandleSize(zoom: number): number {
    // Calculate zoom-independent handle size
    const zoomFactor = Math.max(0.7, Math.min(1.8, 14 / Math.max(zoom, 1)));
    const calculatedSize = this.BASE_HANDLE_SIZE * zoomFactor;
    
    return Math.max(
      this.MIN_HANDLE_SIZE,
      Math.min(this.MAX_HANDLE_SIZE, calculatedSize)
    );
  }

  renderVertexHandles(ctx: CanvasRenderingContext2D, handles: VertexHandle[]): void {
    handles.forEach(handle => {
      if (!handle.isVisible) return;

      const style = this.getVertexHandleStyle(handle);
      
      // Render shadow
      if (style.shadowBlur > 0) {
        ctx.save();
        ctx.shadowColor = style.shadowColor;
        ctx.shadowBlur = style.shadowBlur;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;
        
        ctx.beginPath();
        ctx.arc(handle.position.x, handle.position.y, handle.radius, 0, 2 * Math.PI);
        ctx.fillStyle = style.fillColor;
        ctx.fill();
        
        ctx.restore();
      }

      // Render handle
      ctx.beginPath();
      ctx.arc(handle.position.x, handle.position.y, handle.radius, 0, 2 * Math.PI);
      
      ctx.fillStyle = style.fillColor;
      ctx.fill();
      
      if (style.strokeWidth > 0) {
        ctx.strokeStyle = style.strokeColor;
        ctx.lineWidth = style.strokeWidth;
        ctx.stroke();
      }

      // Render selection indicator
      if (handle.isSelected) {
        ctx.beginPath();
        ctx.arc(handle.position.x, handle.position.y, handle.radius + 2, 0, 2 * Math.PI);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
  }

  renderEdgeHandles(ctx: CanvasRenderingContext2D, handles: EdgeHandle[]): void {
    handles.forEach(handle => {
      if (!handle.isVisible) return;

      const style = this.getEdgeHandleStyle(handle);
      const size = this.calculateHandleSize(this.map.getZoom() || 10) * 0.7;

      // Render as small square
      ctx.fillStyle = style.fillColor;
      ctx.fillRect(
        handle.position.x - size / 2,
        handle.position.y - size / 2,
        size,
        size
      );

      // Render border
      if (style.strokeWidth > 0) {
        ctx.strokeStyle = style.strokeColor;
        ctx.lineWidth = style.strokeWidth;
        ctx.strokeRect(
          handle.position.x - size / 2,
          handle.position.y - size / 2,
          size,
          size
        );
      }
    });
  }

  private getVertexHandleStyle(handle: VertexHandle): HandleStyle {
    if (handle.isDragging) {
      return {
        fillColor: '#4F46E5',
        strokeColor: '#ffffff',
        strokeWidth: 2,
        radius: handle.radius * 1.1,
        shadowBlur: 4,
        shadowColor: 'rgba(0,0,0,0.3)'
      };
    }

    if (handle.isSelected) {
      return {
        fillColor: '#4F46E5',
        strokeColor: '#ffffff',
        strokeWidth: 2,
        radius: handle.radius,
        shadowBlur: 2,
        shadowColor: 'rgba(0,0,0,0.2)'
      };
    }

    return {
      fillColor: '#ffffff',
      strokeColor: '#4F46E5',
      strokeWidth: 2,
      radius: handle.radius,
      shadowBlur: 1,
      shadowColor: 'rgba(0,0,0,0.1)'
    };
  }

  private getEdgeHandleStyle(handle: EdgeHandle): HandleStyle {
    return {
      fillColor: handle.isHovered ? '#4F46E5' : '#ffffff',
      strokeColor: '#4F46E5',
      strokeWidth: 1,
      radius: 0, // Not used for squares
      shadowBlur: 0,
      shadowColor: 'transparent'
    };
  }

  getHitTestRadius(zoom: number): number {
    return this.calculateHandleSize(zoom) + this.HIT_TEST_BUFFER;
  }

  updateHandleStyles(isSelected: boolean, isHovered: boolean): HandleStyle {
    // Dynamic style calculation based on state
    return this.getVertexHandleStyle({
      id: '',
      position: { x: 0, y: 0 },
      latLng: new google.maps.LatLng(0, 0),
      radius: this.calculateHandleSize(this.map.getZoom() || 10),
      isVisible: true,
      isSelected,
      isDragging: false
    });
  }
}
```

### 6.2 Z-Index and Layering Management

**Canvas Layer Organization:**
```typescript
class CanvasLayerManager {
  private readonly LAYER_ORDER = [
    'polygon-fill',
    'polygon-stroke',
    'edge-handles',
    'vertex-handles',
    'preview-lines',
    'selection-indicators'
  ];

  constructor(private ctx: CanvasRenderingContext2D) {}

  renderInOrder(renderFunctions: Map<string, () => void>): void {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);

    // Render layers in order
    this.LAYER_ORDER.forEach(layerName => {
      const renderFn = renderFunctions.get(layerName);
      if (renderFn) {
        this.ctx.save();
        renderFn();
        this.ctx.restore();
      }
    });
  }

  setLayerCompositeOperation(layerName: string): void {
    switch (layerName) {
      case 'polygon-fill':
        this.ctx.globalCompositeOperation = 'source-over';
        break;
      case 'edge-handles':
        this.ctx.globalCompositeOperation = 'source-over';
        break;
      case 'vertex-handles':
        this.ctx.globalCompositeOperation = 'source-over';
        break;
      case 'selection-indicators':
        this.ctx.globalCompositeOperation = 'source-over';
        break;
      default:
        this.ctx.globalCompositeOperation = 'source-over';
    }
  }
}
```

---

## 7. Performance Guidelines

### 7.1 Large Vertex Optimization

**Scalable Rendering System:**
```typescript
interface PerformanceOptimizer {
  optimizeForVertexCount(vertexCount: number): OptimizationStrategy;
  implementViewportCulling(bounds: google.maps.LatLngBounds): void;
  useDirtyRectangles(dirtyRegions: Rectangle[]): void;
  manageMemoryUsage(): void;
}

interface OptimizationStrategy {
  useSimplification: boolean;
  simplificationTolerance: number;
  useViewportCulling: boolean;
  batchRenderOperations: boolean;
  maxRenderFPS: number;
}

class PolygonPerformanceOptimizer implements PerformanceOptimizer {
  private readonly VERTEX_COUNT_THRESHOLDS = {
    SIMPLE: 100,
    MODERATE: 500,
    COMPLEX: 1000,
    EXTREME: 5000
  };

  private lastRenderTime: number = 0;
  private renderQueue: (() => void)[] = [];
  private isRendering: boolean = false;

  optimizeForVertexCount(vertexCount: number): OptimizationStrategy {
    if (vertexCount <= this.VERTEX_COUNT_THRESHOLDS.SIMPLE) {
      return {
        useSimplification: false,
        simplificationTolerance: 0,
        useViewportCulling: false,
        batchRenderOperations: false,
        maxRenderFPS: 60
      };
    }

    if (vertexCount <= this.VERTEX_COUNT_THRESHOLDS.MODERATE) {
      return {
        useSimplification: false,
        simplificationTolerance: 0,
        useViewportCulling: true,
        batchRenderOperations: true,
        maxRenderFPS: 30
      };
    }

    if (vertexCount <= this.VERTEX_COUNT_THRESHOLDS.COMPLEX) {
      return {
        useSimplification: true,
        simplificationTolerance: 0.001, // 0.001 degree tolerance
        useViewportCulling: true,
        batchRenderOperations: true,
        maxRenderFPS: 15
      };
    }

    // Extreme case
    return {
      useSimplification: true,
      simplificationTolerance: 0.01, // 0.01 degree tolerance
      useViewportCulling: true,
      batchRenderOperations: true,
      maxRenderFPS: 10
    };
  }

  implementViewportCulling(bounds: google.maps.LatLngBounds): void {
    // Only render vertices visible in current viewport
    const sw = bounds.getSouthWest();
    const ne = bounds.getNorthEast();
    
    this.visibleBounds = {
      minLat: sw.lat(),
      maxLat: ne.lat(),
      minLng: sw.lng(),
      maxLng: ne.lng()
    };
  }

  useDirtyRectangles(dirtyRegions: Rectangle[]): void {
    // Only redraw regions that have changed
    dirtyRegions.forEach(rect => {
      this.ctx.clearRect(rect.x, rect.y, rect.width, rect.height);
      this.renderRegion(rect);
    });
  }

  private simplifyPolygon(points: PolygonPoint[], tolerance: number): PolygonPoint[] {
    // Douglas-Peucker algorithm implementation
    if (points.length <= 2) return points;

    return this.douglasPeucker(points, tolerance);
  }

  private douglasPeucker(points: PolygonPoint[], tolerance: number): PolygonPoint[] {
    if (points.length <= 2) return points;

    // Find the point with maximum distance from line segment
    let maxDistance = 0;
    let maxIndex = 0;
    const start = points[0];
    const end = points[points.length - 1];

    for (let i = 1; i < points.length - 1; i++) {
      const distance = this.perpendicularDistance(points[i], start, end);
      if (distance > maxDistance) {
        maxDistance = distance;
        maxIndex = i;
      }
    }

    // If max distance is greater than tolerance, recursively simplify
    if (maxDistance > tolerance) {
      const leftPart = this.douglasPeucker(points.slice(0, maxIndex + 1), tolerance);
      const rightPart = this.douglasPeucker(points.slice(maxIndex), tolerance);
      
      return [...leftPart.slice(0, -1), ...rightPart];
    } else {
      return [start, end];
    }
  }

  private perpendicularDistance(point: PolygonPoint, lineStart: PolygonPoint, lineEnd: PolygonPoint): number {
    const A = lineEnd.lat - lineStart.lat;
    const B = lineStart.lng - lineEnd.lng;
    const C = lineEnd.lng * lineStart.lat - lineStart.lng * lineEnd.lat;
    
    return Math.abs(A * point.lng + B * point.lat + C) / Math.sqrt(A * A + B * B);
  }

  scheduleRender(renderFn: () => void, maxFPS: number): void {
    const minInterval = 1000 / maxFPS;
    const now = Date.now();
    
    if (now - this.lastRenderTime >= minInterval) {
      this.lastRenderTime = now;
      renderFn();
    } else {
      // Queue for later
      setTimeout(() => {
        this.scheduleRender(renderFn, maxFPS);
      }, minInterval - (now - this.lastRenderTime));
    }
  }

  manageMemoryUsage(): void {
    // Clean up old render data
    this.renderQueue = [];
    
    // Force garbage collection if available
    if ((window as any).gc) {
      (window as any).gc();
    }
  }
}
```

### 7.2 RequestAnimationFrame Integration

**Smooth Animation System:**
```typescript
class AnimationFrameManager {
  private animationId: number | null = null;
  private renderQueue: (() => void)[] = [];
  private isAnimating: boolean = false;

  constructor(private performanceOptimizer: PolygonPerformanceOptimizer) {}

  scheduleRender(renderFn: () => void): void {
    this.renderQueue.push(renderFn);
    
    if (!this.isAnimating) {
      this.startAnimationLoop();
    }
  }

  private startAnimationLoop(): void {
    this.isAnimating = true;
    
    const animate = () => {
      if (this.renderQueue.length > 0) {
        // Execute all queued render operations
        const operations = [...this.renderQueue];
        this.renderQueue = [];
        
        operations.forEach(op => op());
      }

      if (this.renderQueue.length > 0) {
        this.animationId = requestAnimationFrame(animate);
      } else {
        this.isAnimating = false;
        this.animationId = null;
      }
    };

    this.animationId = requestAnimationFrame(animate);
  }

  stopAnimation(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.isAnimating = false;
    this.renderQueue = [];
  }

  isRunning(): boolean {
    return this.isAnimating;
  }
}
```

---

## 8. Screenshot Integration System

### 8.1 html2canvas Compatibility

**Canvas Overlay Positioning:**
```typescript
interface ScreenshotCompatibilitySystem {
  prepareForScreenshot(): void;
  restoreAfterScreenshot(): void;
  ensureCanvasInclusion(): boolean;
  adjustZIndex(): void;
}

class ScreenshotIntegrationManager implements ScreenshotCompatibilitySystem {
  private originalCanvasStyles: Partial<CSSStyleDeclaration> = {};
  private originalZIndex: string = '';

  constructor(
    private canvas: HTMLCanvasElement,
    private mapContainer: HTMLElement
  ) {}

  prepareForScreenshot(): void {
    // Store original styles
    this.originalCanvasStyles = {
      position: this.canvas.style.position,
      zIndex: this.canvas.style.zIndex,
      pointerEvents: this.canvas.style.pointerEvents,
      transform: this.canvas.style.transform
    };

    // Optimize for html2canvas
    this.canvas.style.position = 'absolute';
    this.canvas.style.zIndex = '1000';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.transform = 'none';
    
    // Force a redraw to ensure canvas is current
    this.forceCanvasRedraw();
  }

  restoreAfterScreenshot(): void {
    // Restore original styles
    Object.entries(this.originalCanvasStyles).forEach(([prop, value]) => {
      if (value !== undefined) {
        (this.canvas.style as any)[prop] = value;
      }
    });
  }

  ensureCanvasInclusion(): boolean {
    // Verify canvas is properly positioned for screenshot
    const mapRect = this.mapContainer.getBoundingClientRect();
    const canvasRect = this.canvas.getBoundingClientRect();
    
    const isProperlyOverlaid = 
      Math.abs(mapRect.left - canvasRect.left) < 1 &&
      Math.abs(mapRect.top - canvasRect.top) < 1 &&
      Math.abs(mapRect.width - canvasRect.width) < 1 &&
      Math.abs(mapRect.height - canvasRect.height) < 1;

    if (!isProperlyOverlaid) {
      this.adjustCanvasPosition();
    }

    return true;
  }

  private adjustCanvasPosition(): void {
    const mapRect = this.mapContainer.getBoundingClientRect();
    
    this.canvas.style.left = '0px';
    this.canvas.style.top = '0px';
    this.canvas.width = mapRect.width * devicePixelRatio;
    this.canvas.height = mapRect.height * devicePixelRatio;
    this.canvas.style.width = `${mapRect.width}px`;
    this.canvas.style.height = `${mapRect.height}px`;
  }

  adjustZIndex(): void {
    // Ensure canvas appears above map but below UI controls
    this.canvas.style.zIndex = '100';
  }

  private forceCanvasRedraw(): void {
    // Trigger a complete redraw of the canvas
    const event = new CustomEvent('force-redraw');
    this.canvas.dispatchEvent(event);
  }
}
```

### 8.2 DOM Placement Optimization

**Canvas Integration Strategy:**
```typescript
class CanvasDOMManager {
  private readonly CANVAS_CLASS = 'polygon-drawing-canvas';
  private readonly CANVAS_ID = 'interactive-polygon-canvas';

  constructor(private mapContainer: HTMLElement) {}

  createAndPositionCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    
    // Set identifiers
    canvas.className = this.CANVAS_CLASS;
    canvas.id = this.CANVAS_ID;
    
    // Position absolutely over map
    canvas.style.position = 'absolute';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.pointerEvents = 'auto';
    canvas.style.zIndex = '10';
    canvas.style.touchAction = 'none'; // Prevent default touch behaviors
    
    // Size to match map container
    this.sizeCanvasToContainer(canvas);
    
    // Insert into map container
    this.mapContainer.appendChild(canvas);
    
    return canvas;
  }

  private sizeCanvasToContainer(canvas: HTMLCanvasElement): void {
    const containerRect = this.mapContainer.getBoundingClientRect();
    
    // Set logical size
    canvas.style.width = `${containerRect.width}px`;
    canvas.style.height = `${containerRect.height}px`;
    
    // Set actual size for high-DPI displays
    canvas.width = containerRect.width * devicePixelRatio;
    canvas.height = containerRect.height * devicePixelRatio;
    
    // Scale context
    const ctx = canvas.getContext('2d')!;
    ctx.scale(devicePixelRatio, devicePixelRatio);
  }

  removeCanvas(): void {
    const canvas = document.getElementById(this.CANVAS_ID);
    if (canvas && canvas.parentNode) {
      canvas.parentNode.removeChild(canvas);
    }
  }

  updateCanvasSize(): void {
    const canvas = document.getElementById(this.CANVAS_ID) as HTMLCanvasElement;
    if (canvas) {
      this.sizeCanvasToContainer(canvas);
    }
  }

  ensureProperLayering(): void {
    const canvas = document.getElementById(this.CANVAS_ID) as HTMLCanvasElement;
    if (!canvas) return;

    // Ensure canvas is positioned correctly relative to map controls
    const mapControls = this.mapContainer.querySelectorAll('[class*="gm-control"]');
    mapControls.forEach(control => {
      const controlElement = control as HTMLElement;
      const currentZIndex = parseInt(controlElement.style.zIndex || '0');
      if (currentZIndex <= 10) {
        controlElement.style.zIndex = '20';
      }
    });
  }
}
```

---

## 9. Initialization Logic System

### 9.1 InitialPolygon Handling

**Startup State Management:**
```typescript
interface InitializationManager {
  handleInitialPolygon(polygon: PolygonPoint[] | undefined): void;
  determineInitialMode(hasPolygon: boolean, requestedMode: string): DrawingMode;
  setupEditingState(polygon: PolygonPoint[]): void;
  validateInitialState(): InitializationResult;
}

interface InitializationResult {
  success: boolean;
  mode: DrawingMode;
  polygon: PolygonPoint[] | null;
  errors: string[];
}

type DrawingMode = 'idle' | 'drawing' | 'editing' | 'completed';

class PolygonInitializationManager implements InitializationManager {
  constructor(
    private polygonManager: PolygonManager,
    private vertexEditingSystem: VertexEditingSystem,
    private geometryValidator: PolygonGeometryValidator
  ) {}

  handleInitialPolygon(polygon: PolygonPoint[] | undefined): void {
    if (!polygon || polygon.length === 0) {
      // No initial polygon - start in drawing mode if requested
      this.polygonManager.setMode('idle');
      return;
    }

    // Validate initial polygon
    const validation = this.geometryValidator.validatePolygon(polygon);
    
    if (!validation.isValid) {
      console.warn('Invalid initial polygon provided:', validation.errors);
      this.polygonManager.setMode('idle');
      return;
    }

    // Set up polygon in editing mode
    this.setupEditingState(polygon);
  }

  determineInitialMode(hasPolygon: boolean, requestedMode: string): DrawingMode {
    if (hasPolygon) {
      // Always start in editing mode if polygon exists
      return 'editing';
    }

    if (requestedMode === 'polygon') {
      // Start in drawing mode if polygon mode requested but no polygon
      return 'drawing';
    }

    // Default to idle
    return 'idle';
  }

  setupEditingState(polygon: PolygonPoint[]): void {
    // Load polygon into manager
    this.polygonManager.loadPolygon(polygon);
    
    // Setup vertex editing
    this.vertexEditingSystem.updateVertexHandles(polygon);
    
    // Set mode to editing
    this.polygonManager.setMode('editing');
    
    // Disable drawing mode
    this.polygonManager.disableDrawingMode();
  }

  validateInitialState(): InitializationResult {
    const currentPolygon = this.polygonManager.getCurrentPolygon();
    const currentMode = this.polygonManager.getCurrentMode();
    const errors: string[] = [];

    // Validate polygon if present
    if (currentPolygon && currentPolygon.length > 0) {
      const validation = this.geometryValidator.validatePolygon(currentPolygon);
      
      if (!validation.isValid) {
        errors.push(...validation.errors.map(e => e.message));
      }
    }

    // Validate mode consistency
    if (currentMode === 'editing' && (!currentPolygon || currentPolygon.length === 0)) {
      errors.push('Cannot be in editing mode without a polygon');
    }

    if (currentMode === 'drawing' && currentPolygon && currentPolygon.length > 0) {
      errors.push('Cannot be in drawing mode with existing polygon');
    }

    return {
      success: errors.length === 0,
      mode: currentMode,
      polygon: currentPolygon,
      errors
    };
  }
}
```

### 9.2 Drawing Mode State Management

**Mode Transition System:**
```typescript
interface ModeTransitionManager {
  transitionToDrawing(): void;
  transitionToEditing(polygon: PolygonPoint[]): void;
  transitionToIdle(): void;
  canTransition(from: DrawingMode, to: DrawingMode): boolean;
}

class PolygonModeTransitionManager implements ModeTransitionManager {
  private currentMode: DrawingMode = 'idle';
  private transitionListeners: Map<string, (() => void)[]> = new Map();

  constructor(
    private polygonManager: PolygonManager,
    private vertexEditingSystem: VertexEditingSystem,
    private eventHandler: UnifiedPointerEventHandler
  ) {}

  transitionToDrawing(): void {
    if (!this.canTransition(this.currentMode, 'drawing')) {
      throw new Error(`Cannot transition from ${this.currentMode} to drawing`);
    }

    // Clean up previous state
    this.cleanupCurrentMode();
    
    // Setup drawing mode
    this.polygonManager.setMode('drawing');
    this.polygonManager.enableDrawingMode();
    this.eventHandler.preventMapInteraction(false); // Allow map interaction until drawing starts
    
    this.currentMode = 'drawing';
    this.notifyTransition('drawing');
  }

  transitionToEditing(polygon: PolygonPoint[]): void {
    if (!this.canTransition(this.currentMode, 'editing')) {
      throw new Error(`Cannot transition from ${this.currentMode} to editing`);
    }

    // Clean up previous state
    this.cleanupCurrentMode();
    
    // Setup editing mode
    this.polygonManager.loadPolygon(polygon);
    this.polygonManager.setMode('editing');
    this.vertexEditingSystem.updateVertexHandles(polygon);
    this.polygonManager.disableDrawingMode();
    
    this.currentMode = 'editing';
    this.notifyTransition('editing');
  }

  transitionToIdle(): void {
    // Clean up everything
    this.cleanupCurrentMode();
    
    this.polygonManager.setMode('idle');
    this.polygonManager.disableDrawingMode();
    this.eventHandler.preventMapInteraction(false);
    
    this.currentMode = 'idle';
    this.notifyTransition('idle');
  }

  canTransition(from: DrawingMode, to: DrawingMode): boolean {
    // Define valid transitions
    const validTransitions: Record<DrawingMode, DrawingMode[]> = {
      'idle': ['drawing', 'editing'],
      'drawing': ['idle', 'editing', 'completed'],
      'editing': ['idle', 'drawing'],
      'completed': ['idle', 'editing']
    };

    return validTransitions[from]?.includes(to) ?? false;
  }

  private cleanupCurrentMode(): void {
    switch (this.currentMode) {
      case 'drawing':
        this.polygonManager.cancelDrawing();
        break;
      case 'editing':
        this.vertexEditingSystem.endVertexDrag();
        break;
    }

    this.eventHandler.preventMapInteraction(false);
  }

  addTransitionListener(mode: DrawingMode, callback: () => void): void {
    const listeners = this.transitionListeners.get(mode) || [];
    listeners.push(callback);
    this.transitionListeners.set(mode, listeners);
  }

  private notifyTransition(mode: DrawingMode): void {
    const listeners = this.transitionListeners.get(mode) || [];
    listeners.forEach(callback => callback());
  }

  getCurrentMode(): DrawingMode {
    return this.currentMode;
  }
}
```

---

## 10. Testing & Acceptance Criteria

### 10.1 Desktop Interaction Testing

**Comprehensive Test Suite:**
```typescript
interface DesktopInteractionTests {
  testMousePolygonDrawing(): Promise<TestResult>;
  testVertexDragging(): Promise<TestResult>;
  testVertexInsertion(): Promise<TestResult>;
  testVertexDeletion(): Promise<TestResult>;
  testPolygonCompletion(): Promise<TestResult>;
  testModeSwitch(): Promise<TestResult>;
}

interface TestResult {
  passed: boolean;
  details: string;
  duration: number;
  errors: string[];
}

class DesktopInteractionTestSuite implements DesktopInteractionTests {
  constructor(
    private polygonSystem: PolygonDrawingSystem,
    private canvas: HTMLCanvasElement
  ) {}

  async testMousePolygonDrawing(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test polygon drawing with mouse clicks
      const testPoints: Point2D[] = [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 200 },
        { x: 100, y: 200 }
      ];

      // Switch to drawing mode
      this.polygonSystem.setMode('drawing');

      // Simulate mouse clicks
      for (const point of testPoints) {
        await this.simulateMouseClick(point);
        await this.delay(100);
      }

      // Complete polygon (double-click)
      await this.simulateDoubleClick(testPoints[0]);

      // Verify polygon was created
      const polygon = this.polygonSystem.getCurrentPolygon();
      if (!polygon || polygon.length !== testPoints.length) {
        errors.push(`Expected ${testPoints.length} vertices, got ${polygon?.length || 0}`);
      }

      // Verify coordinates precision
      polygon?.forEach((point, index) => {
        const expectedLatLng = this.polygonSystem.pixelToLatLng(testPoints[index]);
        const actualLatLng = { lat: point.lat, lng: point.lng };
        
        if (Math.abs(expectedLatLng.lat - actualLatLng.lat) > 1e-6 ||
            Math.abs(expectedLatLng.lng - actualLatLng.lng) > 1e-6) {
          errors.push(`Coordinate precision error at vertex ${index}`);
        }
      });

    } catch (error) {
      errors.push(`Exception during drawing test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Mouse polygon drawing test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testVertexDragging(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Setup test polygon
      const testPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.1, lng: 9.1 },
        { id: 'point-3', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(testPolygon);
      this.polygonSystem.setMode('editing');

      // Test dragging vertex
      const vertexIndex = 1;
      const originalVertex = testPolygon[vertexIndex];
      const dragStart = this.polygonSystem.latLngToPixel(originalVertex);
      const dragEnd = { x: dragStart.x + 50, y: dragStart.y + 50 };

      // Simulate drag operation
      await this.simulateMouseDrag(dragStart, dragEnd);

      // Verify vertex moved
      const updatedPolygon = this.polygonSystem.getCurrentPolygon();
      const updatedVertex = updatedPolygon![vertexIndex];

      if (Math.abs(updatedVertex.lat - originalVertex.lat) < 1e-6 &&
          Math.abs(updatedVertex.lng - originalVertex.lng) < 1e-6) {
        errors.push('Vertex did not move during drag operation');
      }

      // Verify other vertices unchanged
      [0, 2, 3].forEach(i => {
        const original = testPolygon[i];
        const updated = updatedPolygon![i];
        
        if (Math.abs(updated.lat - original.lat) > 1e-10 ||
            Math.abs(updated.lng - original.lng) > 1e-10) {
          errors.push(`Vertex ${i} changed unexpectedly during drag`);
        }
      });

    } catch (error) {
      errors.push(`Exception during vertex dragging test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Vertex dragging test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testVertexInsertion(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Setup test polygon
      const testPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(testPolygon);
      this.polygonSystem.setMode('editing');

      const originalVertexCount = testPolygon.length;

      // Click on edge to insert vertex
      const edge0Midpoint = this.calculateMidpoint(
        this.polygonSystem.latLngToPixel(testPolygon[0]),
        this.polygonSystem.latLngToPixel(testPolygon[1])
      );

      await this.simulateMouseClick(edge0Midpoint);

      // Verify vertex was inserted
      const updatedPolygon = this.polygonSystem.getCurrentPolygon();
      if (!updatedPolygon || updatedPolygon.length !== originalVertexCount + 1) {
        errors.push(`Expected ${originalVertexCount + 1} vertices after insertion, got ${updatedPolygon?.length || 0}`);
      }

      // Verify new vertex is at correct position
      const insertedVertex = updatedPolygon![1]; // Should be inserted at index 1
      const expectedLatLng = this.polygonSystem.pixelToLatLng(edge0Midpoint);
      
      if (Math.abs(insertedVertex.lat - expectedLatLng.lat) > 1e-5 ||
          Math.abs(insertedVertex.lng - expectedLatLng.lng) > 1e-5) {
        errors.push('Inserted vertex position is incorrect');
      }

    } catch (error) {
      errors.push(`Exception during vertex insertion test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Vertex insertion test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testVertexDeletion(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Setup test polygon with 5 vertices (more than minimum)
      const testPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.1, lng: 9.1 },
        { id: 'point-3', lat: 45.05, lng: 9.15 },
        { id: 'point-4', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(testPolygon);
      this.polygonSystem.setMode('editing');

      const originalVertexCount = testPolygon.length;
      const deleteIndex = 2;
      const vertexToDelete = testPolygon[deleteIndex];
      const deletePosition = this.polygonSystem.latLngToPixel(vertexToDelete);

      // Right-click to delete vertex
      await this.simulateRightClick(deletePosition);

      // Verify vertex was deleted
      const updatedPolygon = this.polygonSystem.getCurrentPolygon();
      if (!updatedPolygon || updatedPolygon.length !== originalVertexCount - 1) {
        errors.push(`Expected ${originalVertexCount - 1} vertices after deletion, got ${updatedPolygon?.length || 0}`);
      }

      // Verify correct vertex was removed
      const remainingVertices = updatedPolygon!;
      const shouldRemain = testPolygon.filter((_, i) => i !== deleteIndex);
      
      for (let i = 0; i < shouldRemain.length; i++) {
        const expected = shouldRemain[i];
        const actual = remainingVertices[i];
        
        if (Math.abs(actual.lat - expected.lat) > 1e-10 ||
            Math.abs(actual.lng - expected.lng) > 1e-10) {
          errors.push(`Vertex positions incorrect after deletion at index ${i}`);
        }
      }

      // Test deletion prevention (minimum vertices)
      const minPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(minPolygon);
      const minDeletePosition = this.polygonSystem.latLngToPixel(minPolygon[0]);
      await this.simulateRightClick(minDeletePosition);

      // Should still have 3 vertices
      const finalPolygon = this.polygonSystem.getCurrentPolygon();
      if (!finalPolygon || finalPolygon.length !== 3) {
        errors.push('Allowed deletion below minimum vertex count');
      }

    } catch (error) {
      errors.push(`Exception during vertex deletion test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Vertex deletion test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testPolygonCompletion(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test double-click completion
      this.polygonSystem.setMode('drawing');
      
      const testPoints: Point2D[] = [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 200 },
        { x: 100, y: 200 }
      ];

      // Draw polygon
      for (const point of testPoints) {
        await this.simulateMouseClick(point);
        await this.delay(50);
      }

      // Double-click to complete
      await this.simulateDoubleClick(testPoints[0]);

      // Verify completion
      const polygon = this.polygonSystem.getCurrentPolygon();
      if (!polygon || polygon.length < 3) {
        errors.push('Polygon not completed properly');
      }

      // Verify mode switched to editing
      const currentMode = this.polygonSystem.getCurrentMode();
      if (currentMode !== 'editing') {
        errors.push(`Expected editing mode after completion, got ${currentMode}`);
      }

      // Test escape key completion
      this.polygonSystem.setMode('drawing');
      
      for (const point of testPoints.slice(0, 3)) {
        await this.simulateMouseClick(point);
        await this.delay(50);
      }

      // Press escape to complete
      await this.simulateKeyPress('Escape');

      const escapedPolygon = this.polygonSystem.getCurrentPolygon();
      if (!escapedPolygon || escapedPolygon.length !== 3) {
        errors.push('Escape completion failed');
      }

    } catch (error) {
      errors.push(`Exception during completion test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Polygon completion test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testModeSwitch(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test switching from idle to drawing
      this.polygonSystem.setMode('idle');
      this.polygonSystem.setMode('drawing');
      
      if (this.polygonSystem.getCurrentMode() !== 'drawing') {
        errors.push('Failed to switch to drawing mode');
      }

      // Test switching from drawing to idle (should cleanup)
      await this.simulateMouseClick({ x: 100, y: 100 });
      this.polygonSystem.setMode('idle');
      
      if (this.polygonSystem.getCurrentMode() !== 'idle') {
        errors.push('Failed to switch to idle mode');
      }

      const partialPolygon = this.polygonSystem.getCurrentPolygon();
      if (partialPolygon && partialPolygon.length > 0) {
        errors.push('Partial polygon not cleaned up when switching to idle');
      }

      // Test switching from editing to drawing (should cleanup polygon)
      const testPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(testPolygon);
      this.polygonSystem.setMode('editing');
      this.polygonSystem.setMode('drawing');

      if (this.polygonSystem.getCurrentMode() !== 'drawing') {
        errors.push('Failed to switch from editing to drawing');
      }

      const clearedPolygon = this.polygonSystem.getCurrentPolygon();
      if (clearedPolygon && clearedPolygon.length > 0) {
        errors.push('Existing polygon not cleared when switching to drawing');
      }

    } catch (error) {
      errors.push(`Exception during mode switch test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Mode switching test',
      duration: Date.now() - startTime,
      errors
    };
  }

  // Helper methods for simulation
  private async simulateMouseClick(point: Point2D): Promise<void> {
    const event = new MouseEvent('click', {
      clientX: point.x,
      clientY: point.y,
      button: 0
    });
    this.canvas.dispatchEvent(event);
    return this.delay(10);
  }

  private async simulateDoubleClick(point: Point2D): Promise<void> {
    const event = new MouseEvent('dblclick', {
      clientX: point.x,
      clientY: point.y,
      button: 0
    });
    this.canvas.dispatchEvent(event);
    return this.delay(10);
  }

  private async simulateRightClick(point: Point2D): Promise<void> {
    const event = new MouseEvent('contextmenu', {
      clientX: point.x,
      clientY: point.y,
      button: 2
    });
    this.canvas.dispatchEvent(event);
    return this.delay(10);
  }

  private async simulateMouseDrag(start: Point2D, end: Point2D): Promise<void> {
    // Mouse down
    let event = new MouseEvent('mousedown', {
      clientX: start.x,
      clientY: start.y,
      button: 0
    });
    this.canvas.dispatchEvent(event);
    await this.delay(10);

    // Mouse move
    event = new MouseEvent('mousemove', {
      clientX: end.x,
      clientY: end.y,
      button: 0
    });
    this.canvas.dispatchEvent(event);
    await this.delay(10);

    // Mouse up
    event = new MouseEvent('mouseup', {
      clientX: end.x,
      clientY: end.y,
      button: 0
    });
    this.canvas.dispatchEvent(event);
    await this.delay(10);
  }

  private async simulateKeyPress(key: string): Promise<void> {
    const event = new KeyboardEvent('keydown', {
      key: key,
      code: key
    });
    document.dispatchEvent(event);
    return this.delay(10);
  }

  private calculateMidpoint(p1: Point2D, p2: Point2D): Point2D {
    return {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 10.2 Mobile Touch Testing

**Touch Interaction Test Suite:**
```typescript
class MobileInteractionTestSuite {
  constructor(
    private polygonSystem: PolygonDrawingSystem,
    private canvas: HTMLCanvasElement
  ) {}

  async testTouchPolygonDrawing(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      const testPoints: Point2D[] = [
        { x: 100, y: 100 },
        { x: 200, y: 100 },
        { x: 200, y: 200 },
        { x: 100, y: 200 }
      ];

      this.polygonSystem.setMode('drawing');

      // Simulate touch events
      for (const point of testPoints) {
        await this.simulateTouch(point);
        await this.delay(100);
      }

      // Double-tap to complete
      await this.simulateDoubleTap(testPoints[0]);

      const polygon = this.polygonSystem.getCurrentPolygon();
      if (!polygon || polygon.length !== testPoints.length) {
        errors.push(`Touch drawing failed: expected ${testPoints.length} vertices, got ${polygon?.length || 0}`);
      }

    } catch (error) {
      errors.push(`Exception during touch drawing test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Touch polygon drawing test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testLongPressVertexDeletion(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      const testPolygon: PolygonPoint[] = [
        { id: 'point-0', lat: 45.0, lng: 9.0 },
        { id: 'point-1', lat: 45.1, lng: 9.0 },
        { id: 'point-2', lat: 45.1, lng: 9.1 },
        { id: 'point-3', lat: 45.0, lng: 9.1 }
      ];

      this.polygonSystem.loadPolygon(testPolygon);
      this.polygonSystem.setMode('editing');

      const deleteVertex = testPolygon[1];
      const deletePosition = this.polygonSystem.latLngToPixel(deleteVertex);

      // Long press for deletion
      await this.simulateLongPress(deletePosition, 600);

      const updatedPolygon = this.polygonSystem.getCurrentPolygon();
      if (!updatedPolygon || updatedPolygon.length !== testPolygon.length - 1) {
        errors.push('Long press deletion failed');
      }

    } catch (error) {
      errors.push(`Exception during long press test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Long press vertex deletion test',
      duration: Date.now() - startTime,
      errors
    };
  }

  // Touch simulation helpers
  private async simulateTouch(point: Point2D): Promise<void> {
    const touch = new Touch({
      identifier: 1,
      target: this.canvas,
      clientX: point.x,
      clientY: point.y,
      screenX: point.x,
      screenY: point.y,
      pageX: point.x,
      pageY: point.y
    });

    const event = new TouchEvent('touchstart', {
      touches: [touch],
      targetTouches: [touch],
      changedTouches: [touch]
    });

    this.canvas.dispatchEvent(event);
    return this.delay(10);
  }

  private async simulateDoubleTap(point: Point2D): Promise<void> {
    await this.simulateTouch(point);
    await this.delay(50);
    await this.simulateTouch(point);
    return this.delay(10);
  }

  private async simulateLongPress(point: Point2D, duration: number): Promise<void> {
    const touch = new Touch({
      identifier: 1,
      target: this.canvas,
      clientX: point.x,
      clientY: point.y,
      screenX: point.x,
      screenY: point.y,
      pageX: point.x,
      pageY: point.y
    });

    // Touch start
    let event = new TouchEvent('touchstart', {
      touches: [touch],
      targetTouches: [touch],
      changedTouches: [touch]
    });
    this.canvas.dispatchEvent(event);

    // Wait for long press duration
    await this.delay(duration);

    // Touch end
    event = new TouchEvent('touchend', {
      touches: [],
      targetTouches: [],
      changedTouches: [touch]
    });
    this.canvas.dispatchEvent(event);

    return this.delay(10);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 10.3 Precision Verification Tests

**Coordinate Accuracy Testing:**
```typescript
class PrecisionVerificationSuite {
  private readonly COORDINATE_TOLERANCE = 1e-6; // 6 decimal places
  private readonly PIXEL_TOLERANCE = 1; // 1 pixel

  constructor(
    private polygonSystem: PolygonDrawingSystem,
    private coordinateConverter: CoordinateConverter
  ) {}

  async testCoordinatePrecision(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test coordinate conversion round-trip accuracy
      const testCoordinates: PolygonPoint[] = [
        { id: 'test-1', lat: 45.123456789, lng: 9.987654321 },
        { id: 'test-2', lat: -12.345678901, lng: -78.123456789 },
        { id: 'test-3', lat: 0.000001, lng: 179.999999 },
        { id: 'test-4', lat: -89.999999, lng: -179.999999 }
      ];

      for (const coord of testCoordinates) {
        // Convert to pixel and back
        const latLng = new google.maps.LatLng(coord.lat, coord.lng);
        const pixel = this.coordinateConverter.latLngToPixel(latLng);
        const backToLatLng = this.coordinateConverter.pixelToLatLng(pixel);

        // Check precision loss
        const latDiff = Math.abs(coord.lat - backToLatLng.lat());
        const lngDiff = Math.abs(coord.lng - backToLatLng.lng());

        if (latDiff > this.COORDINATE_TOLERANCE) {
          errors.push(`Latitude precision loss: ${latDiff} for ${coord.lat}`);
        }

        if (lngDiff > this.COORDINATE_TOLERANCE) {
          errors.push(`Longitude precision loss: ${lngDiff} for ${coord.lng}`);
        }
      }

    } catch (error) {
      errors.push(`Exception during precision test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Coordinate precision verification',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testPixelAccuracy(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test pixel conversion accuracy
      const testPixels: Point2D[] = [
        { x: 100.5, y: 150.7 },
        { x: 0, y: 0 },
        { x: 1000, y: 800 },
        { x: 50.123, y: 75.456 }
      ];

      for (const pixel of testPixels) {
        // Convert to lat/lng and back
        const latLng = this.coordinateConverter.pixelToLatLng(pixel);
        const backToPixel = this.coordinateConverter.latLngToPixel(latLng);

        const xDiff = Math.abs(pixel.x - backToPixel.x);
        const yDiff = Math.abs(pixel.y - backToPixel.y);

        if (xDiff > this.PIXEL_TOLERANCE) {
          errors.push(`X pixel accuracy error: ${xDiff} for ${pixel.x}`);
        }

        if (yDiff > this.PIXEL_TOLERANCE) {
          errors.push(`Y pixel accuracy error: ${yDiff} for ${pixel.y}`);
        }
      }

    } catch (error) {
      errors.push(`Exception during pixel accuracy test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Pixel accuracy verification',
      duration: Date.now() - startTime,
      errors
    };
  }
}
```

### 10.4 Performance Threshold Testing

**Performance Benchmarking:**
```typescript
class PerformanceTestSuite {
  private readonly PERFORMANCE_THRESHOLDS = {
    RENDER_TIME_MS: 16, // 60 FPS
    COORDINATE_CONVERSION_MS: 1,
    VERTEX_OPERATION_MS: 5,
    MODE_SWITCH_MS: 100
  };

  constructor(private polygonSystem: PolygonDrawingSystem) {}

  async testRenderPerformance(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      // Test with various polygon sizes
      const testSizes = [10, 50, 100, 500, 1000];

      for (const size of testSizes) {
        const polygon = this.generateTestPolygon(size);
        this.polygonSystem.loadPolygon(polygon);

        // Measure render time
        const renderStart = performance.now();
        this.polygonSystem.forceRedraw();
        const renderTime = performance.now() - renderStart;

        if (renderTime > this.PERFORMANCE_THRESHOLDS.RENDER_TIME_MS) {
          errors.push(`Render time ${renderTime}ms exceeds threshold for ${size} vertices`);
        }

        // Measure frame rate over time
        const frameCount = 60;
        const frameStart = performance.now();
        
        for (let i = 0; i < frameCount; i++) {
          this.polygonSystem.forceRedraw();
        }
        
        const avgFrameTime = (performance.now() - frameStart) / frameCount;
        
        if (avgFrameTime > this.PERFORMANCE_THRESHOLDS.RENDER_TIME_MS) {
          errors.push(`Average frame time ${avgFrameTime}ms exceeds threshold for ${size} vertices`);
        }
      }

    } catch (error) {
      errors.push(`Exception during performance test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Render performance test',
      duration: Date.now() - startTime,
      errors
    };
  }

  async testMemoryUsage(): Promise<TestResult> {
    const startTime = Date.now();
    const errors: string[] = [];

    try {
      if (!(performance as any).memory) {
        // Memory API not available
        return {
          passed: true,
          details: 'Memory testing not available',
          duration: Date.now() - startTime,
          errors: []
        };
      }

      const initialMemory = (performance as any).memory.usedJSHeapSize;

      // Create and destroy many polygons
      for (let i = 0; i < 100; i++) {
        const polygon = this.generateTestPolygon(100);
        this.polygonSystem.loadPolygon(polygon);
        this.polygonSystem.clearPolygon();
      }

      // Force garbage collection if available
      if ((window as any).gc) {
        (window as any).gc();
      }

      const finalMemory = (performance as any).memory.usedJSHeapSize;
      const memoryIncrease = finalMemory - initialMemory;

      // Allow for some memory increase but detect major leaks
      const maxMemoryIncrease = 10 * 1024 * 1024; // 10MB
      
      if (memoryIncrease > maxMemoryIncrease) {
        errors.push(`Memory leak detected: ${memoryIncrease} bytes increase`);
      }

    } catch (error) {
      errors.push(`Exception during memory test: ${error}`);
    }

    return {
      passed: errors.length === 0,
      details: 'Memory usage test',
      duration: Date.now() - startTime,
      errors
    };
  }

  private generateTestPolygon(vertexCount: number): PolygonPoint[] {
    const polygon: PolygonPoint[] = [];
    const centerLat = 45.0;
    const centerLng = 9.0;
    const radius = 0.01;

    for (let i = 0; i < vertexCount; i++) {
      const angle = (2 * Math.PI * i) / vertexCount;
      const lat = centerLat + radius * Math.cos(angle);
      const lng = centerLng + radius * Math.sin(angle);

      polygon.push({
        id: `point-${i}`,
        lat,
        lng
      });
    }

    return polygon;
  }
}
```

---

## Implementation Roadmap

### Phase 1: Core Infrastructure (Week 1-2)
1. **Google Maps OverlayView Setup**
   - Implement PolygonDrawingOverlay class
   - Coordinate conversion system
   - Canvas positioning and sizing

2. **Basic Event Handling**
   - Unified pointer event system
   - Mouse and touch event processing
   - Map interaction prevention

### Phase 2: Drawing Functionality (Week 3-4)
1. **Polygon Drawing**
   - Click-to-add vertex system
   - Preview line rendering
   - Polygon completion logic

2. **Visual Rendering**
   - Canvas drawing operations
   - Styling system (colors, opacity, stroke)
   - Handle rendering

### Phase 3: Editing Features (Week 5-6)
1. **Vertex Editing**
   - Drag and drop vertex movement
   - Vertex insertion on edges
   - Vertex deletion with validation

2. **Geometry Validation**
   - Self-intersection detection
   - Minimum vertex enforcement
   - Coordinate precision management

### Phase 4: Optimization & Integration (Week 7-8)
1. **Performance Optimization**
   - Viewport culling
   - Dirty rectangle rendering
   - Memory management

2. **System Integration**
   - Screenshot compatibility
   - Mode switching
   - State management

### Phase 5: Testing & Polish (Week 9-10)
1. **Comprehensive Testing**
   - Desktop interaction tests
   - Mobile touch tests
   - Performance benchmarks

2. **Documentation & Deployment**
   - API documentation
   - Integration guide
   - Migration assistance

---

## Conclusion

This technical specification provides the complete architecture and implementation details for replacing the deprecated Google Maps Drawing API with a production-ready HTML5 Canvas-based polygon drawing system. The specification addresses all critical technical gaps while maintaining 100% functional compatibility with the existing InteractiveGpsSelector component.

The solution leverages the Google Maps OverlayView pattern for seamless integration, implements robust coordinate conversion systems, provides comprehensive event handling for desktop and mobile platforms, and includes extensive testing frameworks to ensure reliability and performance.

Key advantages of this approach:
- **Future-proof**: Independent of deprecated Google Maps APIs
- **Performance**: Optimized for agricultural field mapping with large vertex counts
- **Compatibility**: Maintains exact visual and functional parity
- **Extensible**: Modular architecture allows for future enhancements
- **Tested**: Comprehensive test suites ensure reliability across platforms

This specification serves as the definitive guide for development teams implementing the Canvas-based polygon drawing replacement, ensuring a smooth transition away from the deprecated Drawing API while preserving all existing functionality and user experience.