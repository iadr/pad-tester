import { Fragment } from 'react';
import {FaPlus } from 'react-icons/fa';
import { FaPlaystation, FaXbox, FaBars, FaMinus } from 'react-icons/fa6';
import { FiCircle, FiSquare, FiTriangle, FiX, FiCopy } from 'react-icons/fi';

const shapes = new Map([
  ['Cruz', FiX],
  ['Círculo', FiCircle],
  ['Cuadrado', FiSquare],
  ['Triángulo', FiTriangle],
  ['PS', FaPlaystation],
  ['Guía', FaXbox],
  ['Menu', FaBars],
  ['View', FiCopy],
  ['Plus', FaPlus],
  ['Minus', FaMinus],
]);

export function ButtonLabel({ name }: { name: string }) {
  const Icon = shapes.get(name);
  return Icon
    ? <Icon role="img" aria-label={name} size="1.2em" style={{ verticalAlign: 'middle' }} />
    : name;
}

export function ActiveButtons({ names }: { names: string[] }) {
  if (!names.length) return 'Sin entradas activas';
  return names.map((name, i) => <Fragment key={name}>
    {i > 0 && ' / '}<ButtonLabel name={name} />
  </Fragment>);
}
