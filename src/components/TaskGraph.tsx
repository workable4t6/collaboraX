import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { motion } from 'motion/react';
import { CheckCircle2, Clock, Flag, AlertCircle, Maximize2, RefreshCw } from 'lucide-react';

interface Task {
  _id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  dependencies?: string[];
  createdAt: string;
}

interface TaskGraphProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

interface Node extends d3.SimulationNodeDatum {
  id: string;
  task: Task;
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
}

export const TaskGraph: React.FC<TaskGraphProps> = ({ tasks, onTaskClick }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const data = useMemo(() => {
    const nodes: Node[] = tasks.map(task => ({
      id: task._id,
      task
    }));

    const links: Link[] = [];
    tasks.forEach(task => {
      if (task.dependencies) {
        task.dependencies.forEach(depId => {
          // Only add links if the dependency exists in the current task list
          if (tasks.some(t => t._id === depId)) {
            links.push({
              source: depId,
              target: task._id
            });
          }
        });
      }
    });

    return { nodes, links };
  }, [tasks]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = 600;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [0, 0, width, height]);

    svg.selectAll('*').remove();

    // Define arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '-0 -5 10 10')
      .attr('refX', 25) // Adjust based on node radius
      .attr('refY', 0)
      .attr('orient', 'auto')
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('xoverflow', 'visible')
      .append('svg:path')
      .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
      .attr('fill', '#94a3b8')
      .style('stroke', 'none');

    const simulation = d3.forceSimulation<Node>(data.nodes)
      .force('link', d3.forceLink<Node, Link>(data.links).id(d => d.id).distance(150))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(60));

    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    const link = g.append('g')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-opacity', 0.6)
      .selectAll<SVGLineElement, Link>('line')
      .data(data.links)
      .join('line')
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#arrowhead)');

    const node = g.append('g')
      .selectAll<SVGGElement, Node>('g')
      .data(data.nodes)
      .join('g')
      .attr('cursor', 'pointer')
      .on('click', (event, d: any) => onTaskClick(d.task))
      .call(d3.drag<SVGGElement, Node>()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended) as any);

    // Node background circle
    node.append('circle')
      .attr('r', 40)
      .attr('fill', (d: any) => d.task.completed ? '#f0fdf4' : '#ffffff')
      .attr('stroke', (d: any) => {
        if (d.task.completed) return '#22c55e';
        switch (d.task.priority) {
          case 'high': return '#ef4444';
          case 'medium': return '#f59e0b';
          case 'low': return '#3b82f6';
          default: return '#e2e8f0';
        }
      })
      .attr('stroke-width', 2)
      .attr('class', 'shadow-sm');

    // Node title (truncated)
    node.append('text')
      .attr('dy', 5)
      .attr('text-anchor', 'middle')
      .attr('font-size', '10px')
      .attr('font-weight', 'bold')
      .attr('fill', '#1e293b')
      .text((d: any) => d.task.title.length > 12 ? d.task.title.substring(0, 10) + '...' : d.task.title);

    // Status icon indicator
    node.append('circle')
      .attr('cx', 25)
      .attr('cy', -25)
      .attr('r', 10)
      .attr('fill', (d: any) => d.task.completed ? '#22c55e' : '#f1f5f9')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 2);

    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => (d.source as Node).x!)
        .attr('y1', (d: any) => (d.source as Node).y!)
        .attr('x2', (d: any) => (d.target as Node).x!)
        .attr('y2', (d: any) => (d.target as Node).y!);

      node
        .attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });

    function dragstarted(event: any, d: Node) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event: any, d: Node) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event: any, d: Node) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }

    return () => {
      simulation.stop();
    };
  }, [data, onTaskClick]);

  return (
    <div ref={containerRef} className="w-full bg-white rounded-3xl border border-secondary-100 shadow-sm overflow-hidden relative min-h-[600px]">
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-3">
        <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-secondary-100 shadow-xl text-xs space-y-3 min-w-[180px]">
          <p className="font-black text-secondary-900 uppercase tracking-widest mb-1 pb-2 border-b border-secondary-50">Dependency Map</p>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-error shadow-sm shadow-error/20"></div>
              <span className="font-bold text-secondary-600">High Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-warning shadow-sm shadow-warning/20"></div>
              <span className="font-bold text-secondary-600">Medium Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-info shadow-sm shadow-info/20"></div>
              <span className="font-bold text-secondary-600">Low Priority</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-success shadow-sm shadow-success/20"></div>
              <span className="font-bold text-secondary-600">Completed</span>
            </div>
          </div>

          <div className="pt-3 border-t border-secondary-50 mt-2 space-y-2">
            <p className="text-[10px] text-secondary-400 font-medium italic leading-tight">
              • Drag nodes to reposition<br/>
              • Scroll to zoom in/out<br/>
              • Click node to edit task
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => {
              if (svgRef.current && containerRef.current) {
                const svg = d3.select(svgRef.current);
                const width = containerRef.current.clientWidth;
                const height = 600;
                svg.transition().duration(750).call(
                  (d3.zoom() as any).transform, 
                  d3.zoomIdentity.translate(0, 0).scale(1)
                );
              }
            }}
            className="flex items-center gap-2 px-3 py-2 bg-white/90 backdrop-blur-sm border border-secondary-100 rounded-xl text-[10px] font-bold text-secondary-600 hover:text-primary-600 hover:border-primary-200 transition-all shadow-sm"
            title="Reset Zoom"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Reset View
          </button>
        </div>
      </div>
      <svg ref={svgRef} className="w-full h-full cursor-move bg-secondary-50/20" />
    </div>
  );
};
